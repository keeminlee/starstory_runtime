-- Migration: 005_attachments
-- Adds the attachments table for BYO asset upload (maps, tokens, handouts).
-- Assets are image-only: png / jpeg / webp. MAX file size enforced at the API
-- layer (25 MB); the DB records byte_size for informational purposes.
-- At least one of session_id / document_id must be non-NULL (CHECK constraint).

CREATE TABLE IF NOT EXISTS attachments (
  id            TEXT    PRIMARY KEY,
  campaign_id   TEXT    NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  session_id    TEXT             REFERENCES sessions(id)  ON DELETE SET NULL,
  document_id   TEXT             REFERENCES documents(id) ON DELETE SET NULL,
  filename      TEXT    NOT NULL,                         -- original filename as uploaded
  stored_path   TEXT    NOT NULL UNIQUE,                  -- relative to CAMPAIGNS_ROOT, e.g. {slug}/assets/{uuid}.png
  mime_type     TEXT    NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp')),
  byte_size     INTEGER NOT NULL,
  uploaded_by   TEXT    NOT NULL,                         -- user id
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (session_id IS NOT NULL OR document_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_attachments_campaign  ON attachments (campaign_id);
CREATE INDEX IF NOT EXISTS idx_attachments_session   ON attachments (session_id);
CREATE INDEX IF NOT EXISTS idx_attachments_document  ON attachments (document_id);
