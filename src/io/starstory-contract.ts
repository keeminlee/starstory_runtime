// Bot-side Starstory contract — writes transcripts and session events to the shared starstory.sqlite.
// Both this module and apps/web/lib/db/index.ts point at the same file via STARSTORY_DB_PATH or
// the default ./data/starstory.sqlite relative to process CWD.
//
// Do NOT use getDbForCampaign() or the legacy control.sqlite connection here.
// This module opens the Starstory DB directly, mirroring the web-side connection pattern.

import path from "node:path";
import fs from "node:fs";
import Database from "better-sqlite3";
import type { TranscriptRecord, SpeakerSegment } from "../../apps/web/lib/types/transcript.js";
import type { SessionEventType, SessionEventPayload } from "../../apps/web/lib/types/session-event.js";
import { log } from "../utils/logger.js";

const contractLog = log.withScope("starstory-contract");

// ---------------------------------------------------------------------------
// DB connection — mirrors apps/web/lib/db/index.ts open pattern
// ---------------------------------------------------------------------------

const DEFAULT_DB_PATH = path.resolve(process.cwd(), "data", "starstory.sqlite");

let _db: Database.Database | null = null;

function resolveDbPath(): string {
  return process.env.STARSTORY_DB_PATH
    ? path.resolve(process.env.STARSTORY_DB_PATH)
    : DEFAULT_DB_PATH;
}

function getStarDb(): Database.Database {
  if (_db) return _db;
  const dbPath = resolveDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  _db = new Database(dbPath);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  contractLog.info(`Opened starstory DB at ${dbPath}`);
  return _db;
}

// ---------------------------------------------------------------------------
// ID generator — simple, no dependency
// ---------------------------------------------------------------------------

function newId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Writes a completed transcript record to the shared starstory.sqlite transcripts table.
 * The caller supplies all fields except createdAt (set by DB default).
 */
export function writeTranscript(record: Omit<TranscriptRecord, "createdAt">): string {
  const db = getStarDb();
  const id = record.id || newId("tr");
  const speakerSegmentsJson = record.speakerSegments
    ? JSON.stringify(record.speakerSegments)
    : null;

  db.prepare(
    `INSERT INTO transcripts (id, session_id, raw_text, speaker_segments, started_at, ended_at, source)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    record.sessionId,
    record.rawText,
    speakerSegmentsJson,
    record.startedAt ?? null,
    record.endedAt ?? null,
    record.source,
  );

  contractLog.info(`Wrote transcript ${id} for session ${record.sessionId} (source=${record.source})`);
  return id;
}

/**
 * Emits a session lifecycle event to the shared starstory.sqlite session_events table.
 * occurredAt defaults to now if not supplied in payload context.
 */
export function emitSessionEvent(
  type: SessionEventType,
  sessionId: string,
  payload?: Omit<SessionEventPayload, "type">,
): string {
  const db = getStarDb();
  const id = newId("evt");
  const occurredAt = new Date().toISOString();
  const fullPayload: SessionEventPayload = { type, ...(payload ?? {}) } as SessionEventPayload;
  const payloadJson = JSON.stringify(fullPayload);

  db.prepare(
    `INSERT INTO session_events (id, session_id, event_type, payload, occurred_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, sessionId, type, payloadJson, occurredAt);

  contractLog.info(`Emitted ${type} event ${id} for session ${sessionId}`);
  return id;
}
