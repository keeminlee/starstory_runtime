-- Migration: 006_entity_updates
-- Staging table for LLM-suggested entity changes extracted from session recaps.
-- DM reviews each row and accepts/rejects. Accepted rows apply to `entities`.
-- Rejected rows only flip status — no write to `entities`.

CREATE TABLE IF NOT EXISTS entity_updates (
  id                          TEXT    PRIMARY KEY,
  campaign_id                 TEXT    NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  session_id                  TEXT    NOT NULL REFERENCES sessions(id)  ON DELETE CASCADE,

  -- 'new_entity': LLM found an entity not previously in the registry
  -- 'description_update': LLM found new description text for an existing entity
  update_kind                 TEXT    NOT NULL CHECK (update_kind IN ('new_entity', 'description_update')),

  -- FK to entities — NULL for new_entity until DM accepts (then populated)
  entity_id                   TEXT             REFERENCES entities(id)  ON DELETE SET NULL,

  -- Fields populated for new_entity suggestions
  suggested_name              TEXT,
  suggested_type              TEXT    CHECK (suggested_type IN ('PC', 'NPC', 'location', 'faction', 'item')),
  suggested_revealed_description TEXT,
  suggested_hidden_description   TEXT,

  -- Lifecycle
  status                      TEXT    NOT NULL DEFAULT 'pending'
                                      CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at                  TEXT    NOT NULL DEFAULT (datetime('now')),
  resolved_at                 TEXT
);

CREATE INDEX IF NOT EXISTS idx_entity_updates_campaign_status
  ON entity_updates (campaign_id, status);

CREATE INDEX IF NOT EXISTS idx_entity_updates_session_status
  ON entity_updates (session_id, status);
