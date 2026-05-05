/**
 * Overlay Server: HTTP + WebSocket
 * Serves token bar webpage and broadcasts speaking events
 */

import express, { Router, Request, Response } from 'express';
import { createServer, Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import * as path from 'path';
import { log } from '../utils/logger.js';
import { setSpeaking, getSpeakingState, onSpeakingStateChange, setPresence, getPresenceState, onPresenceStateChange } from './speakingState.js';
import { loadRegistryForScope } from '../registry/loadRegistry.js';
import { getGuildDmRoleId, resolveCampaignSlug } from '../campaign/guildConfig.js';
import { cfg } from '../config/env.js';

const overlayLog = log.withScope("overlay");

const app = express();
let httpServer: HttpServer | null = null;
let wss: WebSocketServer | null = null;

const overlayPort = cfg.overlay.port;
const dmRoleId = cfg.discord?.dmRoleId ?? '';

/**
 * In-memory active-guild for the overlay's HTTP routes (notably /tokens.json).
 * The HTTP request itself carries no guild context, so commands like /lab overlay
 * call setOverlayActiveGuild(...) to tell the overlay which campaign's registry
 * to serve. Falls back to cfg.discord.guildId (GUILD_ID env), then errors.
 */
let overlayActiveGuild: { guildId: string } | null = null;

export function setOverlayActiveGuild(guildId: string): void {
  if (typeof guildId === 'string' && guildId.trim().length > 0) {
    overlayActiveGuild = { guildId: guildId.trim() };
  }
}

export function getOverlayActiveGuild(): string | null {
  if (overlayActiveGuild?.guildId) return overlayActiveGuild.guildId;
  if (cfg.discord?.guildId && cfg.discord.guildId.trim().length > 0) return cfg.discord.guildId.trim();
  return null;
}

// In-memory broadcast queue (buffer messages if no active connections)
const activeBroadcasters = new Set<WebSocket>();

/**
 * Build token configuration from registry
 * Returns {order: [...], tokens: {...}} structure
 */
export function buildTokensFromRegistry(scope: { guildId: string; campaignSlug: string }) {
  const registry = loadRegistryForScope(scope);
  const tokens: Record<string, { label: string; img: string }> = {};
  const order: string[] = [];
  const addToken = (id: string, token: { label: string; img: string }) => {
    tokens[id] = token;
    if (!order.includes(id)) {
      order.push(id);
    }
  };

  // Add DM token first. Prefer the per-guild DM role configured via the
  // setup/awaken flow; fall back to the global DM_ROLE_ID env var.
  const effectiveDmRoleId =
    (scope?.guildId ? getGuildDmRoleId(scope.guildId) : null) || dmRoleId;
  if (effectiveDmRoleId) {
    addToken(effectiveDmRoleId, {
      label: 'DM',
      img: '/static/tokens/dm.png',
    });
    overlayLog.debug(`Added DM token (role ${effectiveDmRoleId})`);
  }

  // Add PC tokens from registry (sorted by canonical name)
  const pcs = registry.characters.filter(c => c.type === 'pc').sort((a, b) => a.canonical_name.localeCompare(b.canonical_name));
  for (const pc of pcs) {
    if (pc.discord_user_id) {
      const tokenName = pc.canonical_name.toLowerCase().replace(/\s+/g, '_');
      addToken(pc.discord_user_id, {
        label: pc.canonical_name,
        img: `/static/tokens/${tokenName}.png`,
      });
      overlayLog.debug(`Added PC token: ${pc.canonical_name}`);
    }
  }

  for (const token of cfg.overlay.extraTokens) {
    addToken(token.id, {
      label: token.label,
      img: token.img ?? `/static/tokens/${token.label.toLowerCase().replace(/\s+/g, '_')}.png`,
    });
    overlayLog.debug(`Added extra overlay token: ${token.label}`);
  }

  // Add Meepo token last
  addToken('meepo', {
    label: 'Meepo',
    img: '/static/tokens/meepo.png',
  });

  overlayLog.info(`Built tokens for ${order.length} characters`);
  return { order, tokens };
}

/**
 * Setup routes for the overlay server
 */
function setupRoutes(router: Router) {
  // Serve overlay.html
  router.get('/overlay', (req: Request, res: Response) => {
    const overlayPath = path.join(process.cwd(), 'overlay', 'overlay.html');
    res.sendFile(overlayPath);
  });

  // Serve tokens.json (dynamically loaded from registry).
  // Guild resolution priority:
  //   1) ?guild_id=<id> query param (explicit per-request override)
  //   2) overlayActiveGuild — set by the most recent /lab overlay invocation
  //   3) cfg.discord.guildId — env GUILD_ID fallback
  router.get('/tokens.json', (req: Request, res: Response) => {
    try {
      const queryGuildId = typeof req.query?.guild_id === 'string' ? req.query.guild_id : null;
      const overlayGuildId = (queryGuildId && queryGuildId.trim().length > 0)
        ? queryGuildId.trim()
        : getOverlayActiveGuild();
      if (!overlayGuildId) {
        throw new Error(
          'OVERLAY runtime scope missing guildId. Run /lab overlay from a guild once, or set GUILD_ID env, or pass ?guild_id=<id>.'
        );
      }

      const campaignSlug = resolveCampaignSlug({ guildId: overlayGuildId });
      const tokens = buildTokensFromRegistry({ guildId: overlayGuildId, campaignSlug });
      res.json(tokens);
    } catch (error) {
      overlayLog.error(`Failed to build tokens: ${error}`);
      res.status(500).json({ error: 'Failed to load tokens' });
    }
  });

  // Serve static assets (images, etc.)
  router.use('/static', express.static(path.join(process.cwd(), 'overlay', 'static')));

  app.use(router);
}

/**
 * Send message to all connected WebSocket clients
 */
function broadcastToClients(message: Record<string, unknown>) {
  if (!wss) return;

  const data = JSON.stringify(message);
  let sentCount = 0;

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
      sentCount++;
    }
  });
}

/**
 * Handle new WebSocket connection
 * Send state sync on connect
 */
function setupWebSocket() {
  if (!httpServer) return;

  wss = new WebSocketServer({ server: httpServer });
  wss.on('error', (error: any) => {
    const code = String(error?.code ?? '');
    if (code === 'EADDRINUSE') {
      overlayLog.warn(`Overlay WebSocket disabled: port ${overlayPort} already in use`);
      return;
    }
    overlayLog.error(`WebSocket server error: ${error}`);
  });

  wss.on('connection', (ws: WebSocket) => {
    activeBroadcasters.add(ws);

    // Send current speaking and presence state to new client
    const currentSpeakingState = getSpeakingState();
    const currentPresenceState = getPresenceState();
    const stateSync = {
      type: 'state-sync',
      speaking: Object.fromEntries(currentSpeakingState),
      presence: Object.fromEntries(currentPresenceState),
    };
    ws.send(JSON.stringify(stateSync));

    ws.on('close', () => {
      overlayLog.debug('WebSocket client disconnected');
      activeBroadcasters.delete(ws);
    });

    ws.on('error', (error) => {
      overlayLog.error(`WebSocket error: ${error}`);
    });
  });
}

/**
 * Start the overlay server
 * Call this early in bot startup (before Discord init, independent)
 */
export async function startOverlayServer() {
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    const settleResolve = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const settleReject = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    httpServer = createServer(app);
    const router = Router();

    httpServer.once('error', (error: any) => {
      const code = String(error?.code ?? '');
      if (code === 'EADDRINUSE') {
        overlayLog.warn(`Overlay disabled: http://localhost:${overlayPort}/overlay already bound by another process`);
        try {
          if (wss) {
            wss.close();
            wss = null;
          }
          if (httpServer) {
            httpServer.close();
            httpServer = null;
          }
        } catch {
          // ignore cleanup errors on startup collision path
        }
        settleResolve();
        return;
      }

      overlayLog.error(`Overlay startup failed: ${error}`);
      settleReject(error);
    });

    setupRoutes(router);
    setupWebSocket();

    // Listen for speaking state changes and broadcast
    onSpeakingStateChange((id: string, speaking: boolean, meta?: { reason?: string }) => {
      broadcastToClients({
        type: 'speaking',
        id,
        speaking,
        reason: meta?.reason,
        t: Date.now(),
      });
    });

    // Listen for presence state changes and broadcast
    onPresenceStateChange((id: string, present: boolean) => {
      broadcastToClients({
        type: 'presence',
        id,
        present,
        t: Date.now(),
      });
    });

    httpServer.listen(overlayPort, () => {
      overlayLog.info(`http://localhost:${overlayPort}/overlay`);
      settleResolve();
    });
  });
}

/**
 * Emit speaking event for a token
 * Should be called from receiver (DM/PCs) and speaker (Meepo)
 */
export function overlayEmitSpeaking(
  id: string,
  speaking: boolean,
  options?: {
    immediate?: boolean;
    reason?: string;
  }
) {
  setSpeaking(id, speaking, options);
}

/**
 * Emit presence event for a token
 * Should be called from voiceStateUpdate handler when users join/leave voice
 */
export function overlayEmitPresence(id: string, present: boolean) {
  setPresence(id, present);
}

export function overlayRefreshPresence(ids: Iterable<string>): { present: number; cleared: number } {
  const presentIds = new Set(
    Array.from(ids)
      .map((id) => id.trim())
      .filter(Boolean),
  );
  let cleared = 0;

  for (const [id, present] of getPresenceState()) {
    if (present && !presentIds.has(id)) {
      setPresence(id, false);
      cleared++;
    }
  }

  for (const id of presentIds) {
    setPresence(id, true);
  }

  return { present: presentIds.size, cleared };
}

/**
 * Stop overlay server (cleanup)
 */
export async function stopOverlayServer() {
  if (wss) {
    wss.clients.forEach((client) => client.close());
    wss.close();
    wss = null;
  }
  if (httpServer) {
    httpServer.close();
    httpServer = null;
  }
}
