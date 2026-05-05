/**
 * Voice-Rei daily log writer.
 *
 * Appends compact "lived-memory" entries to a daily markdown file so main
 * Rei can catch up on what happened during voice sessions. Captures beats —
 * not full transcripts (audio is large; raw transcripts live elsewhere).
 *
 * Default destination: <repo-root>/../rei-room/voice-rei/log/YYYY-MM-DD.md.
 * Override via VOICE_REI_LOG_DIR env var (resolved by cfg.voiceRei.logDir).
 *
 * Graceful failure: missing directory or unwritable path => warn and continue.
 * Voice flow must never crash because the log could not be written.
 *
 * Plan: docs/week_6/05_02_2026/PLANS/voice-rei-meepo-bridge/ (Step 4).
 */

import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { cfg } from "../config/env.js";
import { log } from "../utils/logger.js";

const reiLog = log.withScope("voice-rei-log");

export type VoiceReiLogEntryType =
  | "utterance"
  | "emotional_beat"
  | "decision"
  | "promise"
  | "follow_up"
  | "funny"
  | "keemin_state";

export type VoiceReiLogEntry = {
  /** ISO 8601 timestamp. Defaults to now() if omitted. */
  timestamp?: string;
  /** Speaker label (e.g. "Keemin", "Rei"). */
  speaker: string;
  /** One-line beat — keep it small; this is lived-memory, not transcript. */
  content: string;
  /** Beat classification. Defaults to "utterance" for MVP. */
  type?: VoiceReiLogEntryType;
};

const DEFAULT_LOG_DIR_RELATIVE = join("..", "rei-room", "voice-rei", "log");

let warnedMissingDir = false;

function resolveLogDir(): string {
  const explicit = cfg.voiceRei.logDir;
  if (explicit && explicit.trim().length > 0) {
    return resolve(explicit);
  }
  return resolve(process.cwd(), DEFAULT_LOG_DIR_RELATIVE);
}

function todayDateStamp(now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function timeStamp(now: Date = new Date()): string {
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function ensureDir(dir: string): boolean {
  try {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    return true;
  } catch (error) {
    if (!warnedMissingDir) {
      warnedMissingDir = true;
      const message = error instanceof Error ? error.message : String(error);
      reiLog.warn(`voice-rei log dir unavailable (${dir}): ${message}; entries will be skipped`);
    }
    return false;
  }
}

function ensureHeader(filePath: string, dateStamp: string): void {
  if (existsSync(filePath)) return;
  const header = `# Voice-Rei Log — ${dateStamp}\n\n`;
  writeFileSync(filePath, header, "utf8");
}

/**
 * Append a single entry to today's voice-rei log file.
 * Never throws — log failure must not break the voice loop.
 */
export function appendVoiceReiLogEntry(entry: VoiceReiLogEntry): void {
  try {
    const now = entry.timestamp ? new Date(entry.timestamp) : new Date();
    if (Number.isNaN(now.getTime())) {
      reiLog.warn(`voice-rei log: invalid timestamp "${entry.timestamp}"; using now()`);
    }
    const useNow = Number.isNaN(now.getTime()) ? new Date() : now;
    const dir = resolveLogDir();
    if (!ensureDir(dir)) return;

    const dateStamp = todayDateStamp(useNow);
    const filePath = join(dir, `${dateStamp}.md`);
    ensureHeader(filePath, dateStamp);

    const type = entry.type ?? "utterance";
    const content = entry.content.replace(/\s+/g, " ").trim();
    if (content.length === 0) return;

    const line = `- **${timeStamp(useNow)}** [${type}] ${entry.speaker}: ${content}\n`;
    appendFileSync(filePath, line, "utf8");
  } catch (error) {
    if (!warnedMissingDir) {
      const message = error instanceof Error ? error.message : String(error);
      reiLog.warn(`voice-rei log append failed: ${message}`);
    }
  }
}

/** Test-only: reset the dir-warning latch so the next failure logs again. */
export function _resetVoiceReiLogWarnings(): void {
  warnedMissingDir = false;
}
