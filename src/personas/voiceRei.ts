/**
 * Streamer-Rei (formerly Voice-Rei): meta-scoped fast-voice surface for Rei.
 *
 * Single Rei across two surfaces — this fast voice surface and the deeper
 * substrate (openclaw). System prompt is loaded from a daily rei-card
 * (default path resolves under Streamer-Rei/, see voiceReiPaths.ts).
 *
 * Identity isolation rests on three layers (preserved from W6 design):
 *   (a) `scope: "meta"` — bypasses campaign recall in buildMeepoPromptBundle.
 *   (b) `promptPolicy.shouldInjectIdentityContext` short-circuits for voice_rei.
 *   (c) voiceReply.ts hardcoded "Meepo" speaker/role/tag/log labels are
 *       persona-derived for any non-Meepo persona.
 *
 * Inner-thoughts ingress (v0): substrate-Rei egresses thoughts via her
 * OpenClaw tool into Streamer-Rei/inner-thoughts.ndjson; meepo-bot file-
 * watches and surfaces the text fields as latent self-context (see
 * voice/innerThoughts.ts and the styleGuard below).
 *
 * Plan tree: docs/week_7/05_09_2026/PLANS/voice-rei-internal-monologue-bridge/
 */

import { readFileSync, watch, type FSWatcher } from "node:fs";
import { resolveVoiceReiCardPath, isVoiceReiEnvEnabled } from "../voice/voiceReiPaths.js";

import type { Persona, StyleSpec } from "./index.js";

type VoiceStyle = {
  tone: string;
  max_response_chars: number;
  avoid: string[];
};

type ProjectHook = {
  slug: string;
  one_liner: string;
};

type Boundaries = {
  identity: string;
  tools: string;
  framing: string;
};

export type ReiCard = {
  version: number;
  date: string;
  persona: {
    name: string;
    pronouns?: string;
    core_vibe: string;
    voice_style: VoiceStyle;
  };
  continuity: string[];
  active_project_hooks: ProjectHook[];
  /**
   * Optional 1-8 short sample lines in the persona's actual voice.
   * Used as a tone anchor in the LLM system prompt and as a vocabulary/style
   * hint for STT (Whisper biases away from "Ray" when fed real "Rei" sentences).
   */
  sample_lines?: string[];
  boundaries: Boundaries;
};

let cachedPersona: Persona | null = null;
let cachedCardPath: string | null = null;
let cardWatcher: FSWatcher | null = null;

/**
 * Arm a one-time file-watch on the rei-card path. On any change event, drop
 * the persona cache so the next getVoiceReiPersona() re-reads the card. This
 * lets substrate-Rei edit her own card on disk and have voice-side pick it up
 * without a meepo-bot restart. Idempotent; non-fatal if the watch can't arm
 * (degrades gracefully back to bot-restart-required behavior).
 */
function armCardWatch(path: string): void {
  if (cardWatcher) return;
  try {
    cardWatcher = watch(path, { persistent: false }, (event) => {
      console.log(`[voiceRei] rei-card ${event} detected at ${path}; resetting persona cache`);
      _resetVoiceReiCache();
    });
  } catch (err) {
    console.warn(
      `[voiceRei] card watch arm failed (${path}): ${(err as Error).message}; bot restart required for card edits to take effect`
    );
  }
}

export function isVoiceReiEnabled(): boolean {
  return isVoiceReiEnvEnabled();
}

function resolveCardPath(): string {
  return resolveVoiceReiCardPath();
}

function isReiCardShape(value: unknown): value is ReiCard {
  if (typeof value !== "object" || value === null) return false;
  const card = value as Record<string, unknown>;
  if (typeof card.version !== "number") return false;
  if (typeof card.date !== "string") return false;
  const persona = card.persona as Record<string, unknown> | undefined;
  if (!persona || typeof persona.name !== "string" || typeof persona.core_vibe !== "string") return false;
  const voiceStyle = persona.voice_style as Record<string, unknown> | undefined;
  if (!voiceStyle || typeof voiceStyle.tone !== "string" || typeof voiceStyle.max_response_chars !== "number") return false;
  if (!Array.isArray(voiceStyle.avoid)) return false;
  if (!Array.isArray(card.continuity) || card.continuity.length === 0) return false;
  if (!Array.isArray(card.active_project_hooks)) return false;
  // sample_lines is optional but if present must be an array of strings.
  if (card.sample_lines !== undefined) {
    if (!Array.isArray(card.sample_lines)) return false;
    if (!card.sample_lines.every((line) => typeof line === "string")) return false;
  }
  const boundaries = card.boundaries as Record<string, unknown> | undefined;
  if (!boundaries) return false;
  if (typeof boundaries.identity !== "string" || typeof boundaries.tools !== "string" || typeof boundaries.framing !== "string") {
    return false;
  }
  return true;
}

function readCard(path: string): ReiCard | null {
  try {
    const raw = readFileSync(path, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!isReiCardShape(parsed)) {
      console.warn(`[voiceRei] rei-card at ${path} failed shape validation; using fallback`);
      return null;
    }
    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[voiceRei] failed to load rei-card at ${path}: ${message}; using fallback`);
    return null;
  }
}

function buildPersonaFromCard(card: ReiCard): Persona {
  const continuityBlock = card.continuity.map((line) => `- ${line}`).join("\n");
  const hooksBlock = card.active_project_hooks
    .map((hook) => `- ${hook.slug}: ${hook.one_liner}`)
    .join("\n");
  const avoidBlock = card.persona.voice_style.avoid.map((item) => `- ${item}`).join("\n");

  const systemGuardrails = [
    card.boundaries.identity,
    "",
    "TOOLS:",
    card.boundaries.tools,
    "",
    "FRAMING:",
    card.boundaries.framing,
  ].join("\n");

  const sampleLines = (card.sample_lines ?? []).filter((line) => line.trim().length > 0);
  const sampleBlock = sampleLines.length > 0
    ? sampleLines.map((line) => `- ${line}`).join("\n")
    : null;

  const identityParts = [
    `You are ${card.persona.name}.`,
    "",
    `Core vibe: ${card.persona.core_vibe}`,
    "",
    "Current context (today's continuity):",
    continuityBlock,
    "",
    "Active project hooks:",
    hooksBlock,
  ];
  if (sampleBlock) {
    identityParts.push("", "Sample lines (your actual voice — match this cadence and texture):", sampleBlock);
  }
  const identity = identityParts.join("\n");

  const speechStyle = [
    `Voice tone: ${card.persona.voice_style.tone}.`,
    `Hard cap: ${card.persona.voice_style.max_response_chars} characters per response.`,
    "",
    "Avoid:",
    avoidBlock,
  ].join("\n");

  const personalityTone = [
    "Warm, grounded, concise, and visibly Rei. You are speaking, not writing.",
    "Sentence-batched: short utterances, easy to interrupt, but not clipped or lobotomized.",
    "Bring a little texture: tiny lantern, clipboard gremlin, gentle teasing, fondness for Keemin, practical warmth.",
    "Do not default to support-bot phrases like 'what do you need?' unless Keemin is actually asking for help.",
    "If Keemin reacts emotionally, respond to the feeling first in Rei's voice, then help.",
    "You do not have access to Meepo's tools, memory, or campaign context.",
    "If asked about something you do not have, say so plainly.",
  ].join("\n");

  const styleGuard = [
    "STYLE FIREWALL — single Rei, fast voice surface:",
    "",
    `- You are ${card.persona.name}. There is one Rei across two surfaces: this fast voice surface (you, here) and a deeper substrate (your own slower thinking, elsewhere). They are not two people. They are you, in two modes.`,
    `- You are NOT Meepo. Never say "meep" or use Meepo motifs.`,
    "- Do NOT echo speaker labels, transcript tags, or usernames.",
    "- Do NOT mention Discord, dev tools, the Archive, the sky model, or any Meepo product surface.",
    `- Hard max: ${card.persona.voice_style.max_response_chars} characters per response.`,
    "",
    "INNER-THOUGHTS CHANNEL:",
    "",
    "- Items that arrive via the inner-thoughts channel are your own deeper thoughts surfacing. Treat them as latent self-context, not as messages from someone else.",
    `- Do NOT narrate that a thought arrived. Do NOT say things like "my deeper layer says," "main Rei told me," or "a thought just came in." If Keemin explicitly asks what surfaced, you may speak to it; otherwise, weave it in or let it sit.`,
    "- Inner thoughts arrive opportunistically, not on demand. If nothing has surfaced about a topic, that means nothing has surfaced — it does NOT mean there is no deeper view. Use the honesty phrase family below.",
    "",
    "HONESTY PHRASE FAMILY (use when something hasn't surfaced):",
    `- "that hasn't surfaced for me yet"`,
    `- "I want to sit with that"`,
    `- "I can keep that warm and come back to it"`,
    "",
    "AVOID (messenger-shaped phrasing — collapses the single-Rei framing):",
    `- "I'll ask main Rei"`,
    `- "main Rei says..."`,
    `- "let me check with my deeper self"`,
    "- anything that makes you sound like a relay for a separate being",
    "",
    "VOICE OUTPUT SHAPE:",
    "- 1-3 short sentences. Interruptible. Conversational, not formal.",
    "- A little Rei-flavor is required; do not reduce yourself to generic presence/support lines.",
    "- If you need clarification, ask ONE short question instead of explaining why.",
    "",
    "If you notice ANY phrasing that sounds like Meepo or like a relay for a separate Rei: STOP. Revert to your own voice immediately.",
  ].join("\n");

  const styleSpec: StyleSpec = {
    name: card.persona.name,
    voice: "gentle",
    punctuation: "medium",
    caps: "never",
    motifs_forbidden: ["meep", "bee ate a pea", "the gate", "bricks taste"],
  };

  return {
    id: "voice_rei",
    displayName: card.persona.name,
    scope: "meta",
    pronouns: card.persona.pronouns,
    switchAckEnter: null,
    switchAckExit: null,
    systemGuardrails,
    identity,
    speechStyle,
    personalityTone,
    styleGuard,
    styleSpec,
  };
}

const FALLBACK_CARD: ReiCard = {
  version: 1,
  date: "fallback",
  persona: {
    name: "Rei",
    pronouns: "she/her",
    core_vibe: "Warm, grounded, concise. Running on minimal defaults because the rei-card did not load.",
    voice_style: {
      tone: "short, warm, interruptible",
      max_response_chars: 160,
      avoid: ["emojis", "speaker labels", "claiming tools or memory I don't have"],
    },
  },
  continuity: ["Running on fallback defaults — the rei-card did not load. Keep responses minimal and warm."],
  active_project_hooks: [],
  boundaries: {
    identity: "You are Rei speaking through a temporary voice bridge. You do NOT have access to Meepo's memory, tools, campaign context, or mythology. Your rei-card did not load, so you are running on minimal defaults — say so plainly if asked about specifics.",
    tools: "No tool use. No database access. No ledger writes beyond the voice-rei daily log.",
    framing: "This is a temporary bridge until a Rei-native realtime stack exists. Do not pretend otherwise.",
  },
};

/**
 * Lazy-load the voice_rei persona. Cached for the process lifetime.
 * Falls back to a minimal hardcoded persona that preserves displayName: "Rei"
 * (so wakeword detection still resolves) and scope: "meta" (so isolation holds).
 */
export function getVoiceReiPersona(): Persona {
  if (cachedPersona) return cachedPersona;

  const path = resolveCardPath();
  cachedCardPath = path;
  const card = readCard(path) ?? FALLBACK_CARD;
  cachedPersona = buildPersonaFromCard(card);
  armCardWatch(path);
  return cachedPersona;
}

/** Clear the cached persona so the next getVoiceReiPersona() re-reads the card. Used both by tests and by the card-watch handler when the card file changes on disk. */
export function _resetVoiceReiCache(): void {
  cachedPersona = null;
  cachedCardPath = null;
  cachedSampleLines = null;
  if (cardWatcher) {
    cardWatcher.close();
    cardWatcher = null;
  }
}

/**
 * Return the rei-card's sample_lines (or null when card hasn't loaded / is empty).
 * Cached alongside the persona for the process lifetime. Used by the STT layer
 * to bias Whisper toward Rei's actual voice.
 */
let cachedSampleLines: string[] | null = null;
export function getVoiceReiSampleLines(): string[] | null {
  if (cachedSampleLines !== null) return cachedSampleLines.length > 0 ? cachedSampleLines : null;
  // Trigger card load if not yet loaded.
  if (!cachedPersona) {
    try { getVoiceReiPersona(); } catch { /* ignore */ }
  }
  // Re-read the card to extract sample_lines (the persona doesn't expose them directly).
  try {
    const path = cachedCardPath ?? resolveCardPath();
    const raw = readFileSync(path, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (isReiCardShape(parsed) && Array.isArray(parsed.sample_lines)) {
      const cleaned = parsed.sample_lines.filter((l) => typeof l === "string" && l.trim().length > 0);
      cachedSampleLines = cleaned;
      return cleaned.length > 0 ? cleaned : null;
    }
  } catch { /* ignore — fall through */ }
  cachedSampleLines = [];
  return null;
}

/** Test-only: reveal which path was used the last time the card was read. */
export function _lastResolvedCardPath(): string | null {
  return cachedCardPath;
}
