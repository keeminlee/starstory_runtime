// Shared types for entity_updates staging table (Chronicle sub-step 8.2).
// entity_updates rows are LLM-suggested changes awaiting DM review.

export type EntityUpdateKind = "new_entity" | "description_update";
export type EntityUpdateStatus = "pending" | "accepted" | "rejected";
export type EntityType = "PC" | "NPC" | "location" | "faction" | "item";

export interface EntityUpdate {
  id: string;
  campaign_id: string;
  session_id: string;
  update_kind: EntityUpdateKind;
  /** Populated after DM accepts a new_entity row; null until then (or for description_update). */
  entity_id: string | null;
  /** new_entity fields */
  suggested_name: string | null;
  suggested_type: EntityType | null;
  suggested_revealed_description: string | null;
  suggested_hidden_description: string | null;
  /** Lifecycle */
  status: EntityUpdateStatus;
  created_at: string;
  resolved_at: string | null;
}

/** Minimal shape returned by extractEntityUpdates (before DB insertion). */
export interface ExtractedNewEntity {
  name: string;
  type: EntityType;
  revealed_description: string;
  hidden_description?: string;
}

export interface ExtractedDescriptionUpdate {
  entity_id: string;
  new_text: string;
}

export interface ExtractEntityUpdatesResult {
  new_entities: ExtractedNewEntity[];
  description_updates: ExtractedDescriptionUpdate[];
}
