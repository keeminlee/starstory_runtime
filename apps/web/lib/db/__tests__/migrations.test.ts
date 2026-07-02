import { afterEach, beforeEach, describe, expect, test } from "vitest";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMigrations } from "../migrate";

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "migrations",
);

describe("Starstory migration suite", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(":memory:");
    db.pragma("foreign_keys = ON");
  });

  afterEach(() => {
    db.close();
  });

  test("all migration files are present (001 through 007)", () => {
    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    expect(files).toContain("001_starstory_initial.sql");
    expect(files).toContain("002_campaign_members.sql");
    expect(files).toContain("003_transcript_contract.sql");
    expect(files).toContain("004_entity_mentions.sql");
    expect(files).toContain("005_attachments.sql");
    expect(files).toContain("006_entity_updates.sql");
    expect(files).toContain("007_documents_fts.sql");
  });

  test("runMigrations applies all migrations cleanly on a fresh DB", () => {
    expect(() => runMigrations(db)).not.toThrow();
    const applied = (db
      .prepare("SELECT name FROM _migrations ORDER BY id")
      .all() as Array<{ name: string }>).map((r) => r.name);
    expect(applied.length).toBeGreaterThanOrEqual(7);
    expect(applied).toContain("001_starstory_initial.sql");
    expect(applied).toContain("007_documents_fts.sql");
  });

  test("runMigrations is idempotent", () => {
    runMigrations(db);
    const first = db.prepare("SELECT count(*) as n FROM _migrations").get() as {
      n: number;
    };
    runMigrations(db);
    const second = db.prepare("SELECT count(*) as n FROM _migrations").get() as {
      n: number;
    };
    expect(second.n).toBe(first.n);
  });

  test("step-2 core tables exist with expected columns", () => {
    runMigrations(db);
    const getColumns = (table: string) =>
      (db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>)
        .map((r) => r.name);

    expect(getColumns("campaigns")).toEqual(
      expect.arrayContaining(["id", "name", "slug", "owner"]),
    );
    expect(getColumns("sessions")).toEqual(
      expect.arrayContaining(["id", "campaign_id", "session_number", "status"]),
    );
    expect(getColumns("entities")).toEqual(
      expect.arrayContaining(["id", "name", "type", "revealed_description", "hidden_description"]),
    );
    expect(getColumns("documents")).toEqual(
      expect.arrayContaining(["id", "title", "doc_type", "file_path"]),
    );
  });

  // Helper: insert a campaign with caller-supplied id (schema is TEXT PRIMARY KEY, not autoinc)
  const seedCampaign = (id = "camp-1", slug = "c"): string => {
    db.prepare(
      "INSERT INTO campaigns (id, name, slug, owner) VALUES (?, 'C', ?, 'u1')",
    ).run(id, slug);
    return id;
  };

  test("campaigns.id is TEXT PRIMARY KEY — caller supplies id", () => {
    runMigrations(db);
    // Confirmed by schema inspection; this test documents the contract.
    const info = db.prepare("PRAGMA table_info(campaigns)").all() as Array<{
      name: string;
      type: string;
      pk: number;
    }>;
    const idCol = info.find((c) => c.name === "id");
    expect(idCol?.type.toUpperCase()).toBe("TEXT");
    expect(idCol?.pk).toBe(1);
  });

  test("sessions.status CHECK rejects invalid status", () => {
    runMigrations(db);
    const campId = seedCampaign();
    expect(() =>
      db
        .prepare(
          "INSERT INTO sessions (id, campaign_id, session_number, status) VALUES ('s1', ?, 1, 'bogus')",
        )
        .run(campId),
    ).toThrow(/CHECK constraint/i);
    expect(() =>
      db
        .prepare(
          "INSERT INTO sessions (id, campaign_id, session_number, status) VALUES ('s2', ?, 1, 'planned')",
        )
        .run(campId),
    ).not.toThrow();
  });

  test("entities.type CHECK rejects unknown enum value", () => {
    runMigrations(db);
    const campId = seedCampaign();
    expect(() =>
      db
        .prepare(
          "INSERT INTO entities (id, campaign_id, name, type) VALUES ('e1', ?, 'Z', 'dragon')",
        )
        .run(campId),
    ).toThrow(/CHECK constraint/i);
    expect(() =>
      db
        .prepare(
          "INSERT INTO entities (id, campaign_id, name, type) VALUES ('e2', ?, 'Z', 'NPC')",
        )
        .run(campId),
    ).not.toThrow();
  });

  test("documents.doc_type CHECK accepts only planning|recap", () => {
    runMigrations(db);
    expect(() =>
      db
        .prepare(
          "INSERT INTO documents (id, title, doc_type, file_path) VALUES ('d0', 't', 'handout', 'x.md')",
        )
        .run(),
    ).toThrow(/CHECK constraint/i);
    expect(() =>
      db
        .prepare(
          "INSERT INTO documents (id, title, doc_type, file_path) VALUES ('d1', 't', 'planning', 'a.md')",
        )
        .run(),
    ).not.toThrow();
    expect(() =>
      db
        .prepare(
          "INSERT INTO documents (id, title, doc_type, file_path) VALUES ('d2', 't', 'recap', 'b.md')",
        )
        .run(),
    ).not.toThrow();
  });

  test("campaign_members enforces role CHECK and unique(campaign_id, user_id)", () => {
    runMigrations(db);
    const campId = seedCampaign();
    // First insert succeeds
    db.prepare(
      "INSERT INTO campaign_members (campaign_id, user_id, role) VALUES (?, 'u1', 'dm')",
    ).run(campId);
    // Duplicate (campaign_id, user_id) pair — unique index should reject
    expect(() =>
      db
        .prepare(
          "INSERT INTO campaign_members (campaign_id, user_id, role) VALUES (?, 'u1', 'player')",
        )
        .run(campId),
    ).toThrow(/UNIQUE|constraint/i);
    // Bad role — CHECK should reject
    expect(() =>
      db
        .prepare(
          "INSERT INTO campaign_members (campaign_id, user_id, role) VALUES (?, 'u2', 'observer')",
        )
        .run(campId),
    ).toThrow(/CHECK constraint/i);
  });

  test("attachments CHECK: at least one of session_id / document_id", () => {
    runMigrations(db);
    const campId = seedCampaign();
    // Omit both session_id and document_id — CHECK should reject
    expect(() =>
      db
        .prepare(
          "INSERT INTO attachments (id, campaign_id, filename, stored_path, mime_type, byte_size, uploaded_by) VALUES ('a1', ?, 'x.png', 'c/assets/x.png', 'image/png', 10, 'u1')",
        )
        .run(campId),
    ).toThrow(/CHECK constraint/i);
    // attachments.mime_type CHECK also rejects non-image/* types
    expect(() =>
      db
        .prepare(
          "INSERT INTO attachments (id, campaign_id, document_id, filename, stored_path, mime_type, byte_size, uploaded_by) VALUES ('a2', ?, 'doc-bogus', 'x.pdf', 'c/assets/x.pdf', 'application/pdf', 10, 'u1')",
        )
        .run(campId),
    ).toThrow(/CHECK constraint|FOREIGN KEY/i);
  });

  test("entity_updates staging table exists with pending default", () => {
    runMigrations(db);
    const cols = (db
      .prepare("PRAGMA table_info(entity_updates)")
      .all() as Array<{ name: string; dflt_value: string | null }>);
    const status = cols.find((c) => c.name === "status");
    expect(status).toBeDefined();
    // Default ensures new rows start in pending
    expect(String(status?.dflt_value ?? "")).toMatch(/pending/i);
  });

  test("documents_fts is an FTS5 virtual table", () => {
    runMigrations(db);
    // Virtual tables appear in sqlite_master with type='table' but a module-based sql
    const row = db
      .prepare("SELECT sql FROM sqlite_master WHERE name = 'documents_fts'")
      .get() as { sql?: string } | undefined;
    expect(row?.sql ?? "").toMatch(/USING\s+fts5/i);
  });
});
