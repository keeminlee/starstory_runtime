// Starstory database connection — singleton per process.
// Uses better-sqlite3 (synchronous), WAL mode, and foreign key enforcement.
// Runs migrations on first open.

import path from "node:path";
import fs from "node:fs";
import Database from "better-sqlite3";
import { runMigrations } from "./migrate.js";

const DEFAULT_DB_PATH = path.resolve(process.cwd(), "data", "starstory.sqlite");

let _db: Database.Database | null = null;

function resolveDbPath(): string {
  return process.env.STARSTORY_DB_PATH
    ? path.resolve(process.env.STARSTORY_DB_PATH)
    : DEFAULT_DB_PATH;
}

function openDb(): Database.Database {
  const dbPath = resolveDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  runMigrations(db);
  return db;
}

/** Returns the singleton Starstory database, opening and migrating on first call. */
export function getDb(): Database.Database {
  if (!_db) _db = openDb();
  return _db;
}

/** Close and reset the singleton (useful in tests). */
export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}
