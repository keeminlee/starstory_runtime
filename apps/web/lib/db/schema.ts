// Starstory skeletal schema description.
// This is a documentation-level module: it describes the SQLite tables and their
// columns so that query helpers and tests can reference column metadata without
// hard-coding strings.  The source of truth for DDL is migrations/001_starstory_initial.sql.

export const TABLES = {
  campaigns: "campaigns",
  sessions: "sessions",
  entities: "entities",
  documents: "documents",
  entity_mentions: "entity_mentions",
  attachments: "attachments",
} as const;

export type TableName = (typeof TABLES)[keyof typeof TABLES];

// Column lists — useful for SELECT * safety and type-narrowing in query helpers.

export const CAMPAIGN_COLUMNS = [
  "id",
  "name",
  "slug",
  "owner",
  "created_at",
  "updated_at",
] as const;

export const SESSION_COLUMNS = [
  "id",
  "campaign_id",
  "session_number",
  "status",
  "planning_doc_id",
  "recap_doc_id",
  "created_at",
  "updated_at",
] as const;

export const ENTITY_COLUMNS = [
  "id",
  "campaign_id",
  "name",
  "type",
  "revealed_description",
  "hidden_description",
  "created_at",
  "updated_at",
] as const;

export const DOCUMENT_COLUMNS = [
  "id",
  "session_id",
  "title",
  "doc_type",
  "file_path",
  "created_at",
  "updated_at",
] as const;

export const ATTACHMENT_COLUMNS = [
  "id",
  "campaign_id",
  "session_id",
  "document_id",
  "filename",
  "stored_path",
  "mime_type",
  "byte_size",
  "uploaded_by",
  "created_at",
] as const;
