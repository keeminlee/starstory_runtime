/**
 * Migration test for the meepo_convo_log.role CHECK constraint extension
 * to include 'voice_rei'.
 *
 * Reproduces the runtime failure observed 2026-05-02 when Voice-Rei tried
 * to log a turn against a pre-existing campaign DB whose CHECK still read
 * `role IN ('player','meepo','system')`. The migration in db.ts must
 * rebuild the table to allow 'voice_rei' without losing existing rows.
 *
 * Plan: docs/week_6/05_02_2026/PLANS/voice-rei-meepo-bridge/
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import Database from "better-sqlite3";
import { afterEach, expect, test, vi } from "vitest";

const tempDirs: string[] = [];

function configureHermeticEnv(tempDir: string): void {
  vi.stubEnv("DATA_ROOT", tempDir);
  vi.stubEnv("DATA_CAMPAIGNS_DIR", "campaigns");
  vi.stubEnv("DATA_DB_FILENAME", "db.sqlite");
  vi.stubEnv("DISCORD_TOKEN", "test-token");
  vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
  vi.stubEnv("MIGRATIONS_SILENT", "1");
  vi.stubEnv("DEFAULT_CAMPAIGN_SLUG", "default");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        // Ignore transient Windows file lock cleanup failures in test teardown.
      }
    }
  }
});

test("meepo_convo_log role CHECK migration accepts voice_rei rows after rebuild", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "meepo-voice-rei-role-"));
  tempDirs.push(tempDir);
  configureHermeticEnv(tempDir);

  const campaignDir = path.join(tempDir, "campaigns", "default");
  fs.mkdirSync(campaignDir, { recursive: true });
  const legacyDbPath = path.join(campaignDir, "db.sqlite");

  // Hand-build the legacy schema: a sessions table (FK target) and a
  // meepo_convo_log table with the OLD CHECK constraint, plus one
  // pre-existing legal row to prove migration preserves data.
  const legacyDb = new Database(legacyDbPath);
  legacyDb.exec(`
    CREATE TABLE sessions (
      session_id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      label TEXT,
      started_at_ms INTEGER NOT NULL,
      ended_at_ms INTEGER,
      started_by_id TEXT,
      started_by_name TEXT
    );
    INSERT INTO sessions (session_id, guild_id, started_at_ms)
    VALUES ('legacy-session-1', 'guild-1', 1000);

    CREATE TABLE meepo_convo_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT,
      speaker_id TEXT,
      speaker_name TEXT,
      role TEXT CHECK(role IN ('player','meepo','system')) NOT NULL,
      content_raw TEXT NOT NULL,
      content_norm TEXT,
      ts_ms INTEGER NOT NULL,
      FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
    );
    INSERT INTO meepo_convo_log
      (session_id, channel_id, message_id, speaker_id, speaker_name, role, content_raw, ts_ms)
    VALUES
      ('legacy-session-1', 'channel-1', NULL, 'speaker-1', 'Alice', 'player', 'pre-migration row', 999);
  `);

  // Sanity: BEFORE the migration, voice_rei must be rejected by the CHECK.
  expect(() =>
    legacyDb
      .prepare(
        `INSERT INTO meepo_convo_log
           (session_id, channel_id, message_id, speaker_id, speaker_name, role, content_raw, ts_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run("legacy-session-1", "channel-1", null, "rei-bot", "Rei", "voice_rei", "pre-migration voice_rei", 1001)
  ).toThrow(/CHECK constraint failed: role/i);

  legacyDb.close();

  // Run the migration by opening the campaign DB through the production code path.
  const { getDbForCampaign } = await import("../db.js");
  const db = getDbForCampaign("default");

  // The pre-existing 'player' row must survive the rebuild.
  const surviving = db
    .prepare("SELECT role, content_raw FROM meepo_convo_log WHERE session_id = ?")
    .all("legacy-session-1") as Array<{ role: string; content_raw: string }>;
  expect(surviving).toHaveLength(1);
  expect(surviving[0]).toMatchObject({ role: "player", content_raw: "pre-migration row" });

  // The CHECK constraint must now allow 'voice_rei'.
  const insert = db.prepare(
    `INSERT INTO meepo_convo_log
       (session_id, channel_id, message_id, speaker_id, speaker_name, role, content_raw, ts_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  expect(() =>
    insert.run("legacy-session-1", "channel-1", null, "rei-bot", "Rei", "voice_rei", "post-migration voice_rei", 2000)
  ).not.toThrow();

  const round = db
    .prepare("SELECT role, content_raw FROM meepo_convo_log WHERE session_id = ? AND ts_ms = ?")
    .get("legacy-session-1", 2000) as { role: string; content_raw: string } | undefined;
  expect(round).toMatchObject({ role: "voice_rei", content_raw: "post-migration voice_rei" });

  // Negative: a bogus role still trips the constraint after migration.
  expect(() =>
    insert.run("legacy-session-1", "channel-1", null, "x", "y", "garbage_role", "should fail", 3000)
  ).toThrow(/CHECK constraint failed: role/i);
});

test("meepo_convo_log fresh-create schema accepts voice_rei from the start", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "meepo-voice-rei-role-fresh-"));
  tempDirs.push(tempDir);
  configureHermeticEnv(tempDir);

  // No pre-existing campaign DB — getDbForCampaign creates fresh.
  const { getDbForCampaign } = await import("../db.js");
  const db = getDbForCampaign("default");

  // Need a session row for the FK. Schema has evolved; populate every NOT NULL
  // column that exists by introspection so this test stays robust to future migrations.
  const sessionsCols = db.prepare("PRAGMA table_info(sessions)").all() as Array<{ name: string; notnull: number; dflt_value: unknown }>;
  const cols: string[] = [];
  const vals: unknown[] = [];
  const sample: Record<string, unknown> = {
    session_id: "fresh-session-1",
    guild_id: "guild-1",
    started_at_ms: 1000,
    created_at_ms: 1000,
    updated_at_ms: 1000,
    status: "active",
    label: null,
    started_by_id: null,
    started_by_name: null,
    kind: "lab",
    mode_at_start: "lab",
    campaign_slug: "default",
  };
  for (const c of sessionsCols) {
    if (c.notnull && c.dflt_value === null && Object.prototype.hasOwnProperty.call(sample, c.name)) {
      cols.push(c.name);
      vals.push(sample[c.name]);
    }
  }
  // Ensure id-tier columns are present even if some are nullable.
  for (const c of ["session_id", "guild_id"]) {
    if (!cols.includes(c)) {
      cols.push(c);
      vals.push(sample[c]);
    }
  }
  const placeholders = cols.map(() => "?").join(",");
  db.prepare(`INSERT INTO sessions (${cols.join(",")}) VALUES (${placeholders})`).run(...vals);

  expect(() =>
    db
      .prepare(
        `INSERT INTO meepo_convo_log
           (session_id, channel_id, message_id, speaker_id, speaker_name, role, content_raw, ts_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run("fresh-session-1", "channel-1", null, "rei-bot", "Rei", "voice_rei", "fresh-schema voice_rei", 1500)
  ).not.toThrow();

  const row = db
    .prepare("SELECT role FROM meepo_convo_log WHERE session_id = ? AND ts_ms = ?")
    .get("fresh-session-1", 1500) as { role: string } | undefined;
  expect(row?.role).toBe("voice_rei");
});
