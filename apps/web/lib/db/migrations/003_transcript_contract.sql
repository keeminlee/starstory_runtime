-- Migration: 003_transcript_contract
-- Adds transcripts and session_events tables for the bot↔web contract (step 7).
-- Both tables use session_id FK → sessions.id (defined in 001_starstory_initial).

CREATE TABLE IF NOT EXISTS transcripts (
  id               TEXT PRIMARY KEY,
  session_id       TEXT NOT NULL,
  raw_text         TEXT NOT NULL,
  speaker_segments TEXT,                  -- JSON array of SpeakerSegment objects; NULL if not available
  started_at       TEXT,                  -- ISO-8601 timestamp; NULL if unknown
  ended_at         TEXT,                  -- ISO-8601 timestamp; NULL if unknown
  source           TEXT NOT NULL CHECK (source IN ('whisper', 'upload')),
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (session_id) REFERENCES sessions (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS session_events (
  id           TEXT PRIMARY KEY,
  session_id   TEXT NOT NULL,
  event_type   TEXT NOT NULL CHECK (event_type IN ('session_started', 'session_ended', 'transcript_ready')),
  payload      TEXT,                      -- JSON object; NULL for events with no payload
  occurred_at  TEXT NOT NULL,             -- ISO-8601 timestamp; caller-supplied (not DB default)
  FOREIGN KEY (session_id) REFERENCES sessions (id) ON DELETE CASCADE
);
