// Campaign memory search — SQLite FTS5 keyword search + entity-name lookup.
// No embeddings, no vector store (parent plan Decision 3).
//
// FTS indexing is on-demand:
//   - reindexCampaign: bulk populate/repair for all docs in a campaign
//   - indexDocument:   per-document update (callers invoke after writing a doc)
// Auto-wiring indexDocument into writeMarkdown is a step-10 follow-up.

import path from "node:path";
import { getDb } from "@/lib/db/index";
import { readMarkdown } from "@/lib/storage/campaign-fs";
import type { Entity } from "@/lib/types/campaign";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SearchResult {
  file_path: string;
  title: string;
  doc_type: string;
  campaign_slug: string;
  session_id: string | null;
  snippet: string;
  rank: number;
}

export interface EntitySearchResult {
  id: string;
  name: string;
  type: string;
  campaign_id: string;
  revealed_description: string | null;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type FtsRow = {
  file_path: string;
  title: string;
  doc_type: string;
  campaign_slug: string;
  session_id: string | null;
  snippet: string;
  rank: number;
};

type DocumentRow = {
  id: string;
  session_id: string | null;
  title: string;
  doc_type: string;
  file_path: string;
};

type EntityRow = {
  id: string;
  name: string;
  type: string;
  campaign_id: string;
  revealed_description: string | null;
  hidden_description: string | null;
};

type CampaignRow = {
  id: string;
  slug: string;
};

type SessionRow = {
  id: string;
  campaign_id: string;
};

/** Resolve campaign_slug for a document row via its session (or null session_id). */
function resolveCampaignSlug(doc: DocumentRow): string | null {
  const db = getDb();

  if (doc.session_id) {
    const session = db
      .prepare("SELECT id, campaign_id FROM sessions WHERE id = ? LIMIT 1")
      .get(doc.session_id) as SessionRow | undefined;
    if (!session) return null;

    const campaign = db
      .prepare("SELECT id, slug FROM campaigns WHERE id = ? LIMIT 1")
      .get(session.campaign_id) as CampaignRow | undefined;
    return campaign?.slug ?? null;
  }

  // Campaign-level doc: no session_id. We cannot resolve campaign from doc alone
  // without an additional FK. Return null; caller may skip or handle.
  return null;
}

/** Derive folder from doc_type for campaign-fs readMarkdown calls. */
function docTypeToFolder(docType: string): "planning" | "recaps" {
  return docType === "recap" ? "recaps" : "planning";
}

/** Extract filename from an absolute file_path. */
function filePathToFilename(filePath: string): string {
  return path.basename(filePath);
}

// ---------------------------------------------------------------------------
// FTS index management
// ---------------------------------------------------------------------------

/**
 * Index (or re-index) a single document into documents_fts.
 * Reads content from disk via campaign-fs. No-op if file not found.
 * Callers invoke this after writing a document.
 */
export async function indexDocument(
  campaignSlug: string,
  filePath: string,
): Promise<void> {
  const db = getDb();

  const doc = db
    .prepare(
      "SELECT id, session_id, title, doc_type, file_path FROM documents WHERE file_path = ? LIMIT 1",
    )
    .get(filePath) as DocumentRow | undefined;

  if (!doc) {
    console.warn(`[campaign-search] indexDocument: no DB row for file_path=${filePath}`);
    return;
  }

  const folder = docTypeToFolder(doc.doc_type);
  const filename = filePathToFilename(filePath);
  const content = readMarkdown(campaignSlug, folder, filename) ?? "";

  // Remove existing FTS row for this file_path, then insert fresh.
  db.prepare("DELETE FROM documents_fts WHERE file_path = ?").run(filePath);
  db.prepare(
    `INSERT INTO documents_fts (file_path, title, content, doc_type, campaign_slug, session_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(filePath, doc.title, content, doc.doc_type, campaignSlug, doc.session_id ?? null);

  console.log(`[campaign-search] indexed: ${filePath}`);
}

/**
 * Bulk re-index all documents for a campaign.
 * Use after initial data import or to repair a stale FTS index.
 * Returns the count of documents indexed.
 */
export async function reindexCampaign(
  campaignSlug: string,
): Promise<{ indexed: number }> {
  const db = getDb();

  const campaign = db
    .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
    .get(campaignSlug) as CampaignRow | undefined;

  if (!campaign) {
    console.warn(`[campaign-search] reindexCampaign: campaign not found: ${campaignSlug}`);
    return { indexed: 0 };
  }

  // Collect all document rows for this campaign (via sessions + campaign-level docs).
  const docs = db
    .prepare(
      `SELECT d.id, d.session_id, d.title, d.doc_type, d.file_path
       FROM documents d
       LEFT JOIN sessions s ON s.id = d.session_id
       WHERE s.campaign_id = ?
          OR d.session_id IS NULL
       ORDER BY d.created_at`,
    )
    .all(campaign.id) as DocumentRow[];

  // Wipe existing FTS rows for this campaign slug, then re-insert.
  db.prepare("DELETE FROM documents_fts WHERE campaign_slug = ?").run(campaignSlug);

  const insert = db.prepare(
    `INSERT INTO documents_fts (file_path, title, content, doc_type, campaign_slug, session_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  const doReindex = db.transaction(() => {
    let count = 0;
    for (const doc of docs) {
      const folder = docTypeToFolder(doc.doc_type);
      const filename = filePathToFilename(doc.file_path);
      const content = readMarkdown(campaignSlug, folder, filename) ?? "";
      insert.run(
        doc.file_path,
        doc.title,
        content,
        doc.doc_type,
        campaignSlug,
        doc.session_id ?? null,
      );
      count++;
    }
    return count;
  });

  const indexed = doReindex() as number;
  console.log(`[campaign-search] reindexCampaign: indexed ${indexed} docs for ${campaignSlug}`);
  return { indexed };
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/**
 * Full-text search over documents_fts for a campaign.
 * Returns ranked matches with FTS5 snippet() highlighting.
 */
export async function search({
  campaignSlug,
  query,
  limit = 20,
}: {
  campaignSlug: string;
  query: string;
  limit?: number;
}): Promise<SearchResult[]> {
  const db = getDb();

  // FTS5 snippet() args: table-name, column-index (-1 = best), highlight-open, highlight-close, ellipsis, num-tokens
  // content is column index 2 in documents_fts (0-indexed: file_path=0, title=1, content=2)
  const rows = db
    .prepare(
      `SELECT
         file_path,
         title,
         doc_type,
         campaign_slug,
         session_id,
         snippet(documents_fts, 2, '<mark>', '</mark>', '…', 20) AS snippet,
         rank
       FROM documents_fts
       WHERE campaign_slug = ?
         AND documents_fts MATCH ?
       ORDER BY rank
       LIMIT ?`,
    )
    .all(campaignSlug, query, limit) as FtsRow[];

  return rows;
}

/**
 * Entity-name search — thin LIKE query against entities.name for a campaign.
 * Returns revealed_description only (hidden_description omitted; caller applies role guard).
 */
export async function searchEntities({
  campaignSlug,
  query,
}: {
  campaignSlug: string;
  query: string;
}): Promise<EntitySearchResult[]> {
  const db = getDb();

  const campaign = db
    .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
    .get(campaignSlug) as CampaignRow | undefined;

  if (!campaign) return [];

  const rows = db
    .prepare(
      `SELECT id, name, type, campaign_id, revealed_description, hidden_description
       FROM entities
       WHERE campaign_id = ?
         AND name LIKE ?
       ORDER BY name
       LIMIT 20`,
    )
    .all(campaign.id, `%${query}%`) as EntityRow[];

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    campaign_id: r.campaign_id,
    revealed_description: r.revealed_description,
  }));
}
