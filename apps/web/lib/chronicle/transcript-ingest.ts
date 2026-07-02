// Web-side transcript ingest — reads bot-written transcript records from the shared starstory.sqlite.
// Exports: readLatestTranscript, getSessionEntityList, markTranscriptReady.

import { getDb } from "../db/index.js";
import type { TranscriptRecord, SpeakerSegment } from "../types/transcript.js";
import type { Entity } from "../types/campaign.js";

// ---------------------------------------------------------------------------
// Internal row → domain type mappers
// ---------------------------------------------------------------------------

type TranscriptRow = {
  id: string;
  session_id: string;
  raw_text: string;
  speaker_segments: string | null;
  started_at: string | null;
  ended_at: string | null;
  source: string;
  created_at: string;
};

type EntityRow = {
  id: string;
  campaign_id: string;
  name: string;
  type: string;
  revealed_description: string | null;
  hidden_description: string | null;
  created_at: string;
  updated_at: string;
};

type SessionRow = {
  id: string;
  campaign_id: string;
};

function rowToTranscriptRecord(row: TranscriptRow): TranscriptRecord {
  let segments: SpeakerSegment[] | null = null;
  if (row.speaker_segments) {
    try {
      segments = JSON.parse(row.speaker_segments) as SpeakerSegment[];
    } catch {
      console.warn(`[transcript-ingest] Failed to parse speaker_segments for transcript ${row.id}`);
    }
  }
  return {
    id: row.id,
    sessionId: row.session_id,
    rawText: row.raw_text,
    speakerSegments: segments,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    source: row.source as TranscriptRecord["source"],
    createdAt: row.created_at,
  };
}

function rowToEntity(row: EntityRow): Entity {
  return {
    id: row.id,
    campaign_id: row.campaign_id,
    name: row.name,
    type: row.type as Entity["type"],
    revealed_description: row.revealed_description,
    hidden_description: row.hidden_description,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Returns the most recently created transcript for a session, or null if none exists.
 */
export function readLatestTranscript(sessionId: string): TranscriptRecord | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT * FROM transcripts WHERE session_id = ? ORDER BY created_at DESC LIMIT 1`
    )
    .get(sessionId) as TranscriptRow | undefined;

  if (!row) {
    console.log(`[transcript-ingest] No transcript found for session ${sessionId}`);
    return null;
  }

  console.log(`[transcript-ingest] Loaded transcript ${row.id} for session ${sessionId}`);
  return rowToTranscriptRecord(row);
}

export type SessionEntityScope = "session" | "campaign-fallback";

export interface SessionEntityListResult {
  scope: SessionEntityScope;
  entities: Entity[];
}

/**
 * Returns the session-scoped entity list for a session.
 *
 * Session-scoped: queries `entity_mentions` for rows with `session_id = sessionId`
 * and joins to `entities` to retrieve the full entity rows. This surfaces exactly
 * the entities tagged in the session's planning or recap documents.
 *
 * Fallback: if no entity_mentions exist for the session, returns ALL entities for
 * the session's campaign with `scope: 'campaign-fallback'`. Callers should note the
 * scope and use it to inform normalization quality (session-scoped is higher signal).
 *
 * Upgraded in Chronicle sub-step 8.2 from the campaign-scoped alpha stub.
 * Step 7 CLOSEOUT YELLOW driver (session-scoped getter) is now GREEN.
 */
export function getSessionEntityList(sessionId: string): SessionEntityListResult {
  const db = getDb();

  const session = db
    .prepare(`SELECT id, campaign_id FROM sessions WHERE id = ?`)
    .get(sessionId) as SessionRow | undefined;

  if (!session) {
    console.warn(`[transcript-ingest] Session not found: ${sessionId}`);
    return { scope: "campaign-fallback", entities: [] };
  }

  // Attempt session-scoped lookup via entity_mentions.
  const sessionRows = db
    .prepare(
      `SELECT DISTINCT e.*
       FROM entity_mentions em
       JOIN entities e ON e.id = em.entity_id
       WHERE em.session_id = ?
       ORDER BY e.name`
    )
    .all(sessionId) as EntityRow[];

  if (sessionRows.length > 0) {
    console.log(
      `[transcript-ingest] Loaded ${sessionRows.length} session-scoped entities via entity_mentions for session ${sessionId}`
    );
    return { scope: "session", entities: sessionRows.map(rowToEntity) };
  }

  // Fallback: no entity_mentions for this session — return all campaign entities.
  const campaignRows = db
    .prepare(`SELECT * FROM entities WHERE campaign_id = ? ORDER BY name`)
    .all(session.campaign_id) as EntityRow[];

  console.log(
    `[transcript-ingest] No session-scoped mentions found; falling back to ${campaignRows.length} campaign entities for session ${sessionId}`
  );
  return { scope: "campaign-fallback", entities: campaignRows.map(rowToEntity) };
}

/**
 * Inserts a session_events row of type 'transcript_ready', linking a transcript to a session.
 * Called by the web after confirming the transcript record is present and processable.
 */
export function markTranscriptReady(sessionId: string, transcriptId: string): void {
  const db = getDb();
  const id = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const occurredAt = new Date().toISOString();
  const payload = JSON.stringify({ type: "transcript_ready", transcriptId });

  db.prepare(
    `INSERT INTO session_events (id, session_id, event_type, payload, occurred_at)
     VALUES (?, ?, 'transcript_ready', ?, ?)`
  ).run(id, sessionId, payload, occurredAt);

  console.log(`[transcript-ingest] Marked transcript ${transcriptId} ready for session ${sessionId}`);
}
