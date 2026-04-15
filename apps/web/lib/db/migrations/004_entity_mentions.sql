-- Migration: 004_entity_mentions
-- Adds entity_mentions table linking entities <-> documents <-> sessions.
-- mention_kind='planning' is the primary kind for this step (Forge sub-step 5.2).
-- At least one of document_id / session_id must be non-NULL (CHECK constraint).

CREATE TABLE IF NOT EXISTS entity_mentions (
  id           TEXT    PRIMARY KEY,
  campaign_id  TEXT    NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  entity_id    TEXT    NOT NULL REFERENCES entities(id)  ON DELETE CASCADE,
  document_id  TEXT             REFERENCES documents(id) ON DELETE CASCADE,
  session_id   TEXT             REFERENCES sessions(id)  ON DELETE SET NULL,
  mention_kind TEXT    NOT NULL CHECK (mention_kind IN ('planning', 'recap', 'transcript')),
  start_offset INTEGER,
  end_offset   INTEGER,
  created_at   INTEGER NOT NULL,
  CHECK (document_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_entity_mentions_entity_id   ON entity_mentions (entity_id);
CREATE INDEX IF NOT EXISTS idx_entity_mentions_session_id  ON entity_mentions (session_id);
CREATE INDEX IF NOT EXISTS idx_entity_mentions_document_id ON entity_mentions (document_id);
