/**
 * Streamer-Rei inner-thoughts ingress.
 *
 * File-watches the inner-thoughts.ndjson surface that substrate-Rei writes to
 * via her OpenClaw egress tool (G:/openclaw/workspace/voice-rei/send-inner-thought.mjs).
 * Parses each new line as JSON, dedupes by id, and exposes pending text strings
 * for the voice loop to drain just before the next LLM call.
 *
 * Per the v0 design (forum/2026-05-09): channel-as-type. The metadata is
 * transport-only — what enters voice-Rei's working context is the `text` field
 * as latent self-context. No per-ping wrapper, no "main Rei said" framing,
 * no narration of bridge events. The persona prompt teaches voice-Rei what
 * channel arrivals mean (loaded once at startup, not per-ping).
 *
 * Plan: docs/week_7/05_09_2026/PLANS/voice-rei-internal-monologue-bridge/
 */

import { watch, existsSync, mkdirSync, writeFileSync, type FSWatcher } from "node:fs";
import { open, type FileHandle } from "node:fs/promises";
import { dirname } from "node:path";

import { cfg } from "../config/env.js";
import { log } from "../utils/logger.js";

const itLog = log.withScope("inner-thoughts");

type InnerThought = {
  id: string;
  timestamp: string;
  source: string;
  text: string;
  replyTo?: string | null;
  dedupeKey?: string;
};

const SEEN_ID_CAP = 1000;

type State = {
  cursor: number;
  seenIds: Set<string>;
  pending: InnerThought[];
  watcher: FSWatcher | null;
  watchedPath: string | null;
};

const state: State = {
  cursor: 0,
  seenIds: new Set(),
  pending: [],
  watcher: null,
  watchedPath: null,
};

/**
 * Idempotent. Arms the file-watch on the configured inner-thoughts path; reads
 * any existing content first so we pick up records appended while the bot was
 * down. No-op if no path configured. Never throws — voice loop must not fail
 * because the inner-thoughts surface is unreachable.
 */
export async function startInnerThoughtsWatch(): Promise<void> {
  if (state.watcher) return;
  const path = cfg.voiceRei.innerThoughtsPath;
  if (!path) {
    itLog.info("inner-thoughts path not configured; not arming watch");
    return;
  }
  state.watchedPath = path;

  // Ensure the file exists before arming watch — fs.watch throws ENOENT if the
  // file is missing at arm time, which would leave us with no live pings until
  // the next bot restart (after substrate happens to write). Pre-creating an
  // empty file removes that bootstrapping problem; substrate's egress tool
  // appends, so an empty seed is a no-op.
  ensureFileExists(path);

  // Await the initial read so a thought already on disk at arm time (the
  // bot-was-down case) is in `pending` before the first voice_rei turn drains.
  // Without the await, consumePendingInnerThoughts() runs the same tick and
  // misses it — the arm-turn race that hid the bridge until 2026-05-30.
  await readNewSinceCursor(path);
  try {
    state.watcher = watch(path, { persistent: false }, (event) => {
      itLog.debug(`inner-thoughts ${event} event; re-reading`);
      void readNewSinceCursor(path);
    });
    itLog.info(`inner-thoughts watch armed at ${path}`);
  } catch (err) {
    itLog.warn(
      `inner-thoughts watch arm failed (${path}): ${(err as Error).message}; voice loop will not see live pings`
    );
  }
}

function ensureFileExists(path: string): void {
  if (existsSync(path)) return;
  try {
    const dir = dirname(path);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(path, "", { encoding: "utf8", flag: "a" });
    itLog.info(`inner-thoughts file created (empty seed) at ${path}`);
  } catch (err) {
    itLog.warn(`inner-thoughts file seed failed (${path}): ${(err as Error).message}`);
  }
}

async function readNewSinceCursor(path: string): Promise<void> {
  let fh: FileHandle | null = null;
  try {
    fh = await open(path, "r");
    const stat = await fh.stat();
    if (stat.size === state.cursor) return;
    if (stat.size < state.cursor) {
      // File was truncated or replaced; reset cursor and re-read from start.
      itLog.warn(`inner-thoughts size shrunk from ${state.cursor} to ${stat.size}; re-reading from start`);
      state.cursor = 0;
    }
    const length = stat.size - state.cursor;
    const buffer = Buffer.alloc(length);
    await fh.read(buffer, 0, length, state.cursor);
    state.cursor = stat.size;
    const text = buffer.toString("utf8");
    const lines = text.split(/\r?\n/).filter((line) => line.length > 0);
    for (const line of lines) parseAndStash(line);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return; // file appears later when substrate writes; fine
    itLog.warn(`inner-thoughts read failed: ${(err as Error).message}`);
  } finally {
    if (fh) await fh.close();
  }
}

function parseAndStash(line: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    itLog.warn("inner-thoughts: skipping unparseable NDJSON line");
    return;
  }
  if (!isInnerThoughtShape(parsed)) {
    itLog.warn("inner-thoughts: skipping malformed record");
    return;
  }
  if (state.seenIds.has(parsed.id)) return;
  state.seenIds.add(parsed.id);
  if (state.seenIds.size > SEEN_ID_CAP) {
    const oldest = state.seenIds.values().next().value;
    if (oldest !== undefined) state.seenIds.delete(oldest);
  }
  state.pending.push(parsed);
  itLog.info(`received id=${parsed.id} source=${parsed.source}`);
}

function isInnerThoughtShape(value: unknown): value is InnerThought {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === "string"
    && typeof obj.timestamp === "string"
    && typeof obj.source === "string"
    && typeof obj.text === "string"
  );
}

/**
 * Drain all pending inner-thought texts. Called by the voice loop just before
 * the next LLM prompt is built; returned strings are appended to the system
 * prompt as latent self-context. Empty array when nothing pending.
 */
export function consumePendingInnerThoughts(): string[] {
  if (state.pending.length === 0) return [];
  const texts = state.pending.map((thought) => thought.text);
  state.pending = [];
  return texts;
}

/**
 * Runtime status for legibility logging on a voice_rei turn: armed state, watched
 * path, and counts. Deliberately excludes thought text — safe to log. Lets a
 * silent non-arm or zero-drain surface loudly instead of failing invisibly.
 */
export function innerThoughtsStatus(): { armed: boolean; path: string | null; seenIdCount: number; pendingCount: number } {
  return {
    armed: state.watcher !== null,
    path: state.watchedPath,
    seenIdCount: state.seenIds.size,
    pendingCount: state.pending.length,
  };
}

/** Test-only: clear all in-memory state so tests can exercise re-arming. */
export function _resetInnerThoughtsState(): void {
  state.cursor = 0;
  state.seenIds.clear();
  state.pending = [];
  if (state.watcher) {
    state.watcher.close();
    state.watcher = null;
  }
  state.watchedPath = null;
}

/** Test-only inspection. */
export function _inspectInnerThoughtsState(): { cursor: number; seenIdCount: number; pendingCount: number; watchedPath: string | null } {
  return {
    cursor: state.cursor,
    seenIdCount: state.seenIds.size,
    pendingCount: state.pending.length,
    watchedPath: state.watchedPath,
  };
}
