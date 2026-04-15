-- Migration: 007_documents_fts
-- Creates an FTS5 virtual table for full-text search over campaign documents.
--
-- FIRST FTS5 USE in this codebase. better-sqlite3 includes FTS5 by default.
--
-- Design notes:
--   - Content lives on disk (file_path column in `documents`); it is NOT stored in
--     the `documents` row itself. Therefore SQL triggers cannot populate the FTS
--     table (triggers cannot read from the filesystem).
--   - Indexing is handled by application code: `reindexCampaign` for bulk population
--     and `indexDocument` for per-document updates. See lib/chronicle/campaign-search.ts.
--   - This migration only creates the virtual table definition. Initial population
--     happens via an explicit reindexCampaign() call.
--   - campaign_slug is stored here (denormalized from documents → sessions → campaigns)
--     so FTS queries can filter by campaign without a join.

CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
  file_path,
  title,
  content,
  doc_type,
  campaign_slug,
  session_id,
  -- tokenize with unicode61 (default) for broad language support
  tokenize = "unicode61"
);
