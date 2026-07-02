// Starstory session lifecycle event types — shared between bot writer and web reader.
// Mirrors the `session_events` table in 003_transcript_contract.sql.

export type SessionEventType =
  | "session_started"
  | "session_ended"
  | "transcript_ready";

// Discriminated union: each event type carries only the payload it needs.
export type SessionEventPayload =
  | { type: "session_started" }
  | { type: "session_ended"; durationMs?: number }
  | { type: "transcript_ready"; transcriptId: string };

export interface SessionEventRecord {
  id: string;
  sessionId: string;
  eventType: SessionEventType;
  payload: SessionEventPayload | null;
  occurredAt: string;  // ISO-8601; caller-supplied
}
