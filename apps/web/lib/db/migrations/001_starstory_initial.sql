-- Migration: 001_starstory_initial
-- Creates the four skeletal Starstory tables.
-- Excluded (deferred): arcs, arc_id, attachments, entity_mentions, divergence_records, worldbuilding doc type.

CREATE TABLE IF NOT EXISTS campaigns (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  owner       TEXT NOT NULL,  -- Discord user id
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS documents (
  id          TEXT PRIMARY KEY,
  session_id  TEXT,           -- FK to sessions; NULL for campaign-level docs
  title       TEXT NOT NULL,
  doc_type    TEXT NOT NULL CHECK (doc_type IN ('planning', 'recap')),
  file_path   TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (session_id) REFERENCES sessions (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id               TEXT PRIMARY KEY,
  campaign_id      TEXT NOT NULL,
  session_number   INTEGER NOT NULL,
  status           TEXT NOT NULL CHECK (status IN ('planned', 'completed')),
  planning_doc_id  TEXT,  -- FK to documents; NULL until doc created
  recap_doc_id     TEXT,  -- FK to documents; NULL until doc created
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (campaign_id)     REFERENCES campaigns (id) ON DELETE CASCADE,
  FOREIGN KEY (planning_doc_id) REFERENCES documents (id) ON DELETE SET NULL,
  FOREIGN KEY (recap_doc_id)    REFERENCES documents (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS entities (
  id                   TEXT PRIMARY KEY,
  campaign_id          TEXT NOT NULL,
  name                 TEXT NOT NULL,
  type                 TEXT NOT NULL CHECK (type IN ('PC', 'NPC', 'location', 'faction', 'item')),
  revealed_description TEXT,
  hidden_description   TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (campaign_id) REFERENCES campaigns (id) ON DELETE CASCADE
);
