// entity-history.ts — Chronicle sub-step 8.3
//
// Aggregates the revision history of a single entity across all accepted
// entity_updates rows, ordered by session. Provides the data model consumed
// by the EntityWiki component for the chronological timeline view.

import { getDb } from "@/lib/db/index";
import type { Entity, EntityType } from "@/lib/types/campaign";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** One accepted snapshot — either a new-entity acceptance or a description update. */
export interface EntitySnapshot {
  updateId: string;
  sessionId: string;
  sessionNumber: number | null;
  /** The revealed_description text that was applied at this point. */
  revealedText: string;
  /** ISO datetime string when the DM accepted this update. */
  resolvedAt: string | null;
}

export interface MentionContext {
  documentId: string;
  documentTitle: string;
  docType: "planning" | "recap";
  /** Optional snippet from mention_context column, if populated. */
  mentionContext: string | null;
  sessionId: string | null;
  sessionNumber: number | null;
  createdAt: string;
}

export interface EntityHistory {
  entity: Entity;
  snapshots: EntitySnapshot[];
  appearances: MentionContext[];
}

// ---------------------------------------------------------------------------
// Internal DB row shapes
// ---------------------------------------------------------------------------

type EntityRow = {
  id: string;
  campaign_id: string;
  name: string;
  type: EntityType;
  revealed_description: string | null;
  hidden_description: string | null;
  created_at: string;
  updated_at: string;
};

type UpdateRow = {
  id: string;
  session_id: string;
  session_number: number | null;
  suggested_revealed_description: string | null;
  resolved_at: string | null;
};

type MentionRow = {
  document_id: string | null;
  document_title: string | null;
  doc_type: string | null;
  mention_context: string | null;
  session_id: string | null;
  session_number: number | null;
  created_at: string;
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Loads the full history for a single entity:
 * - The current entity row (all fields — callers must strip hidden_description
 *   before passing to player-visible surfaces).
 * - Accepted entity_updates rows (new_entity + description_update), ordered by
 *   session_number ASC, providing the revealed_description timeline.
 * - entity_mentions rows joined with documents and sessions for the
 *   "Appears in" section.
 *
 * Returns null if the entity does not exist.
 */
export function getEntityHistory(entityId: string): EntityHistory | null {
  const db = getDb();

  // Load entity
  const entity = db
    .prepare(
      `SELECT id, campaign_id, name, type, revealed_description, hidden_description,
              created_at, updated_at
       FROM entities WHERE id = ? LIMIT 1`,
    )
    .get(entityId) as EntityRow | undefined;

  if (!entity) return null;

  // Load accepted update history (chronological)
  const updateRows = db
    .prepare(
      `SELECT eu.id,
              eu.session_id,
              s.session_number,
              eu.suggested_revealed_description,
              eu.resolved_at
       FROM entity_updates eu
       LEFT JOIN sessions s ON s.id = eu.session_id
       WHERE eu.entity_id = ?
         AND eu.status = 'accepted'
         AND eu.suggested_revealed_description IS NOT NULL
       ORDER BY s.session_number ASC NULLS LAST, eu.resolved_at ASC`,
    )
    .all(entityId) as UpdateRow[];

  const snapshots: EntitySnapshot[] = updateRows.map((row) => ({
    updateId: row.id,
    sessionId: row.session_id,
    sessionNumber: row.session_number,
    revealedText: row.suggested_revealed_description ?? "",
    resolvedAt: row.resolved_at,
  }));

  // Load appearances (entity_mentions → documents + sessions)
  const mentionRows = db
    .prepare(
      `SELECT em.document_id,
              d.title         AS document_title,
              d.doc_type,
              em.mention_context,
              em.session_id,
              s.session_number,
              em.created_at
       FROM entity_mentions em
       LEFT JOIN documents d  ON d.id  = em.document_id
       LEFT JOIN sessions  s  ON s.id  = em.session_id
       WHERE em.entity_id = ?
       ORDER BY s.session_number ASC NULLS LAST, em.created_at ASC`,
    )
    .all(entityId) as MentionRow[];

  const appearances: MentionContext[] = mentionRows
    .filter((row) => row.document_id !== null)
    .map((row) => ({
      documentId: row.document_id as string,
      documentTitle: row.document_title ?? "Untitled",
      docType: (row.doc_type as "planning" | "recap") ?? "recap",
      mentionContext: row.mention_context,
      sessionId: row.session_id,
      sessionNumber: row.session_number,
      createdAt: row.created_at,
    }));

  return {
    entity: entity as Entity,
    snapshots,
    appearances,
  };
}
