// Starstory transcript contract types — shared between bot writer and web reader.
// Mirrors the `transcripts` table in 003_transcript_contract.sql.

export type TranscriptSource = "whisper" | "upload";

export interface SpeakerSegment {
  speakerId: string;  // Discord user id or speaker label from Whisper diarization
  text: string;
  startMs: number;
  endMs: number;
}

export interface TranscriptRecord {
  id: string;
  sessionId: string;
  rawText: string;
  speakerSegments: SpeakerSegment[] | null;  // null when source lacks diarization
  startedAt: string | null;                   // ISO-8601; null if unknown
  endedAt: string | null;                     // ISO-8601; null if unknown
  source: TranscriptSource;
  createdAt: string;                          // ISO-8601; set by DB default
}
