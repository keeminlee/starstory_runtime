/**
 * Path resolvers for the Streamer-Rei (formerly Voice-Rei) runtime surface.
 *
 * Primary env vars use the `STREAMER_REI_*` prefix and assume the new flat
 * layout under `<STREAMER_REI_DIR>/`. Legacy `VOICE_REI_*` env vars are still
 * accepted with a one-time deprecation warning, but operators should migrate
 * to the new names. The cwd-relative fallback also points at the new
 * `Streamer-Rei/` location, not the old nested `rei-room/voice-rei/` path.
 *
 * Migration plan tree: docs/week_7/05_09_2026/PLANS/voice-rei-internal-monologue-bridge/
 */

import { existsSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

import { getEnv, getEnvBool } from "../config/rawEnv.js";

const _legacyEnvWarnedFor = new Set<string>();

function warnLegacyEnvOnce(legacy: string, primary: string): void {
  if (_legacyEnvWarnedFor.has(legacy)) return;
  _legacyEnvWarnedFor.add(legacy);
  console.warn(
    `[voiceReiPaths] env var ${legacy} is deprecated; please rename to ${primary}. ${legacy} will continue to work for one migration window.`
  );
}

/**
 * Read the first set env var from `names`. Names after the first are treated
 * as legacy aliases and emit a one-time deprecation warning when used.
 */
function envValueWithAliases(names: string[]): string | undefined {
  if (names.length === 0) return undefined;
  const primary = names[0];
  const fromPrimary = getEnv(primary);
  if (fromPrimary) return fromPrimary;
  for (let i = 1; i < names.length; i++) {
    const value = getEnv(names[i]);
    if (value) {
      warnLegacyEnvOnce(names[i], primary);
      return value;
    }
  }
  return undefined;
}

export function isVoiceReiEnvEnabled(): boolean {
  if (getEnv("STREAMER_REI_ENABLED") !== undefined) {
    return getEnvBool("STREAMER_REI_ENABLED", false);
  }
  if (getEnv("VOICE_REI_ENABLED") !== undefined) {
    warnLegacyEnvOnce("VOICE_REI_ENABLED", "STREAMER_REI_ENABLED");
    return getEnvBool("VOICE_REI_ENABLED", false);
  }
  return false;
}

/**
 * Root directory of the Streamer-Rei runtime surface (flat layout).
 * Primary: `STREAMER_REI_DIR`.
 *
 * Legacy `VOICE_REI_ROOM_DIR` compatibility accepts three migration shapes:
 * - already-repointed flat root: `G:/Rei-HQ/Streamer-Rei`
 * - old nested parent before the move: `G:/Rei-HQ/rei-room` -> `.../voice-rei`
 * - old nested parent after the move: `G:/Rei-HQ/rei-room` -> sibling `../Streamer-Rei`
 */
export function resolveStreamerReiDir(): string | null {
  const primary = getEnv("STREAMER_REI_DIR");
  if (primary) return resolve(primary);

  const legacy = getEnv("VOICE_REI_ROOM_DIR");
  if (!legacy) return null;
  warnLegacyEnvOnce("VOICE_REI_ROOM_DIR", "STREAMER_REI_DIR");
  return resolveLegacyVoiceReiRoomDir(legacy);
}

/** Backwards-compat alias; existing callers may still import this name. */
export const resolveVoiceReiRoomDir = resolveStreamerReiDir;

function resolveLegacyVoiceReiRoomDir(rawDir: string): string {
  const legacyDir = resolve(rawDir);
  if (basename(legacyDir).toLowerCase() === "streamer-rei") {
    return legacyDir;
  }

  const siblingStreamerDir = resolve(dirname(legacyDir), "Streamer-Rei");
  if (existsSync(join(siblingStreamerDir, "rei-card.json"))) {
    return siblingStreamerDir;
  }

  const nestedVoiceReiDir = resolve(legacyDir, "voice-rei");
  if (existsSync(join(nestedVoiceReiDir, "rei-card.json"))) {
    return nestedVoiceReiDir;
  }

  return legacyDir;
}

function resolveUnderStreamerReiDir(
  envNames: string[],
  flatRelativeSegments: string[],
  cwdRelativeFallback: string
): string {
  const explicit = envValueWithAliases(envNames);
  if (explicit) return resolve(explicit);

  const dir = resolveStreamerReiDir();
  if (dir) return resolve(dir, ...flatRelativeSegments);

  return resolve(process.cwd(), cwdRelativeFallback);
}

export function resolveVoiceReiCardPath(): string {
  return resolveUnderStreamerReiDir(
    ["STREAMER_REI_CARD_PATH", "VOICE_REI_CARD_PATH"],
    ["rei-card.json"],
    join("..", "Streamer-Rei", "rei-card.json")
  );
}

export function resolveVoiceReiLogDir(): string {
  return resolveUnderStreamerReiDir(
    ["STREAMER_REI_LOG_DIR", "VOICE_REI_LOG_DIR"],
    ["log"],
    join("..", "Streamer-Rei", "log")
  );
}

export function resolveVoiceReiSpeakingStatePath(): string {
  return resolveUnderStreamerReiDir(
    ["STREAMER_REI_SPEAKING_STATE_FILE", "VOICE_REI_SPEAKING_STATE_FILE"],
    ["vmc", "speaking_state.json"],
    join("..", "Streamer-Rei", "vmc", "speaking_state.json")
  );
}

/**
 * NEW (v0 inner-monologue bridge): NDJSON ingress file appended-to by
 * substrate-Rei's OpenClaw egress tool (`G:/openclaw/workspace/voice-rei/send-inner-thought.mjs`).
 * meepo-bot file-watches this path and surfaces incoming `text` fields as
 * latent self-context per the channel-as-type contract.
 */
export function resolveStreamerReiInnerThoughtsPath(): string {
  return resolveUnderStreamerReiDir(
    ["STREAMER_REI_INNER_THOUGHTS_PATH"],
    ["inner-thoughts.ndjson"],
    join("..", "Streamer-Rei", "inner-thoughts.ndjson")
  );
}

/** Test-only: clear the legacy-env-warning latch so tests can re-trigger the warn. */
export function _resetVoiceReiPathsWarnings(): void {
  _legacyEnvWarnedFor.clear();
}
