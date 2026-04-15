// Starstory campaign data model — TypeScript interfaces mirroring the SQLite schema.
// Excluded: arcs, arc_id, entity_mentions, divergence_records, worldbuilding doc type.

export type SessionStatus = "planned" | "completed";

export type EntityType = "PC" | "NPC" | "location" | "faction" | "item";

export type DocType = "planning" | "recap";

export interface Campaign {
  id: string;
  name: string;
  slug: string;
  owner: string; // Discord user id
  created_at: string;
  updated_at: string;
}

export interface Session {
  id: string;
  campaign_id: string;
  session_number: number;
  status: SessionStatus;
  planning_doc_id: string | null;
  recap_doc_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Entity {
  id: string;
  campaign_id: string;
  name: string;
  type: EntityType;
  revealed_description: string | null;
  hidden_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  session_id: string | null;
  title: string;
  doc_type: DocType;
  file_path: string;
  created_at: string;
  updated_at: string;
}

export type AttachmentMime = "image/png" | "image/jpeg" | "image/webp";

export interface Attachment {
  id: string;
  campaign_id: string;
  session_id: string | null;
  document_id: string | null;
  filename: string;
  stored_path: string;
  mime_type: AttachmentMime;
  byte_size: number;
  uploaded_by: string;
  created_at: string;
}
