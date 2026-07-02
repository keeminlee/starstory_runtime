// prior-session.ts — Chronicle sub-step 8.5
//
// Pure DB read: given a sessionId, finds the most recent COMPLETED prior session
// for the same campaign and returns its divergence summary + accepted entity updates.
// No side effects, no LLM calls, no event system (Decision 7 of sub-plan).

import { getDb } from "@/lib/db/index";
import { readMarkdown } from "@/lib/storage/campaign-fs";
import { parseDivergenceEnvelope } from "@/lib/chronicle/divergence-detector";
import type { DivergenceKind } from "@/lib/types/divergence";
import type { EntityUpdateKind, EntityType } from "@/lib/types/entity-update";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DivergenceSummaryItem {
  kind: DivergenceKind;
  planned_ref: string | null;
  actual_ref: string | null;
  note: string;
}

export interface AcceptedEntityUpdateItem {
  id: string;
  update_kind: EntityUpdateKind;
  entity_id: string | null;
  suggested_name: string | null;
  suggested_type: EntityType | null;
  suggested_revealed_description: string | null;
}

export interface PriorSessionInsights {
  priorSessionId: string;
  priorSessionNumber: number;
  chronicleHref: string;
  divergenceSummary: {
    improvised: number;
    skipped: number;
    modified: number;
    items: DivergenceSummaryItem[];
  };
  acceptedEntityUpdates: AcceptedEntityUpdateItem[];
}

// ---------------------------------------------------------------------------
// DB row shapes
// ---------------------------------------------------------------------------

type SessionRow = {
  id: string;
  campaign_id: string;
  session_number: number;
  recap_doc_id: string | null;
  status: string;
};

type DocumentRow = {
  id: string;
  file_path: string;
};

type EntityUpdateRow = {
  id: string;
  update_kind: EntityUpdateKind;
  entity_id: string | null;
  suggested_name: string | null;
  suggested_type: EntityType | null;
  suggested_revealed_description: string | null;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getCurrentSession(sessionId: string): SessionRow | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, campaign_id, session_number, recap_doc_id, status
         FROM sessions WHERE id = ? LIMIT 1`,
      )
      .get(sessionId) as SessionRow | undefined) ?? null
  );
}

function getPriorCompletedSession(
  campaignId: string,
  currentSessionNumber: number,
): SessionRow | null {
  const db = getDb();
  // Most recent completed session strictly before current session number.
  return (
    (db
      .prepare(
        `SELECT id, campaign_id, session_number, recap_doc_id, status
         FROM sessions
         WHERE campaign_id = ?
           AND session_number < ?
           AND status = 'completed'
           AND recap_doc_id IS NOT NULL
         ORDER BY session_number DESC
         LIMIT 1`,
      )
      .get(campaignId, currentSessionNumber) as SessionRow | undefined) ?? null
  );
}

function getDivergenceDoc(sessionId: string): DocumentRow | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, file_path FROM documents
         WHERE session_id = ? AND doc_type = 'recap' AND file_path LIKE '%.divergence.json'
         LIMIT 1`,
      )
      .get(sessionId) as DocumentRow | undefined) ?? null
  );
}

function getAcceptedEntityUpdates(sessionId: string): EntityUpdateRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, update_kind, entity_id, suggested_name, suggested_type,
              suggested_revealed_description
       FROM entity_updates
       WHERE session_id = ? AND status = 'accepted'
       ORDER BY created_at ASC`,
    )
    .all(sessionId) as EntityUpdateRow[];
}

function getCampaignSlugById(campaignId: string): string | null {
  const db = getDb();
  const row = db
    .prepare("SELECT slug FROM campaigns WHERE id = ? LIMIT 1")
    .get(campaignId) as { slug: string } | undefined;
  return row?.slug ?? null;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Returns the prior-session insights for use in the Forge planner.
 * Returns null if no prior completed session with a Chronicle exists.
 *
 * Pure DB read — no LLM calls, no side effects.
 */
export function getPriorSessionInsights(
  sessionId: string,
): PriorSessionInsights | null {
  const current = getCurrentSession(sessionId);
  if (!current) return null;

  const prior = getPriorCompletedSession(
    current.campaign_id,
    current.session_number,
  );
  if (!prior || !prior.recap_doc_id) return null;

  const campaignSlug = getCampaignSlugById(current.campaign_id);
  if (!campaignSlug) return null;

  // Build the Chronicle href for the prior session.
  const chronicleHref = `/campaigns/${campaignSlug}/sessions/${prior.id}/chronicle`;

  // Read divergence data.
  let divergenceSummary: PriorSessionInsights["divergenceSummary"] = {
    improvised: 0,
    skipped: 0,
    modified: 0,
    items: [],
  };

  const divDoc = getDivergenceDoc(prior.id);
  if (divDoc) {
    const parts = divDoc.file_path.split("/");
    const filename = parts[parts.length - 1];
    const rawJson = readMarkdown(campaignSlug, "recaps", filename);
    if (rawJson) {
      const report = parseDivergenceEnvelope(rawJson);
      const items: DivergenceSummaryItem[] = report.divergences.map((d) => ({
        kind: d.kind,
        planned_ref: d.planned_ref,
        actual_ref: d.actual_ref,
        note: d.note,
      }));
      divergenceSummary = {
        improvised: items.filter((i) => i.kind === "improvised").length,
        skipped: items.filter((i) => i.kind === "skipped").length,
        modified: items.filter((i) => i.kind === "modified").length,
        items,
      };
    }
  }

  // Read accepted entity updates.
  const rawUpdates = getAcceptedEntityUpdates(prior.id);
  const acceptedEntityUpdates: AcceptedEntityUpdateItem[] = rawUpdates.map(
    (u) => ({
      id: u.id,
      update_kind: u.update_kind,
      entity_id: u.entity_id,
      suggested_name: u.suggested_name,
      suggested_type: u.suggested_type,
      suggested_revealed_description: u.suggested_revealed_description,
    }),
  );

  return {
    priorSessionId: prior.id,
    priorSessionNumber: prior.session_number,
    chronicleHref,
    divergenceSummary,
    acceptedEntityUpdates,
  };
}
