-- Migration: 002_campaign_members
-- Adds campaign_members table for DM/player role enforcement.
-- Slot: 002 (001 = starstory_initial, 003+ reserved for step 7+).

CREATE TABLE IF NOT EXISTS campaign_members (
  id           TEXT PRIMARY KEY,
  campaign_id  TEXT NOT NULL,
  user_id      TEXT NOT NULL,  -- Discord user id
  role         TEXT NOT NULL CHECK (role IN ('dm', 'player')),
  invited_by   TEXT,           -- Discord user id of inviter; NULL for the founding DM
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (campaign_id) REFERENCES campaigns (id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_campaign_members_campaign_user
  ON campaign_members (campaign_id, user_id);
