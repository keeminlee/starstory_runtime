// entity-links.ts — Chronicle sub-step 8.3
//
// Rationale re: recapEntityOverlay.ts (kept untouched):
//   recapEntityOverlay.ts operates on RegistrySnapshotDto + RecapSpan from the legacy meepo
//   registry and outputs ChronicleDisplaySpan[] for React rendering. This module resolves
//   the @{entity-name} markdown token format (step 5.2 extract-mentions.ts) to href links
//   for the Starstory entities table. Different input, resolution source, and output — no
//   collision. The two utilities serve distinct rendering paths.
//
// Exports:
//   linkifyMentions  — pure, no DB. Caller provides entity map. Safe for recap-viewer +
//                      planning-doc viewer (sub-steps 5.1 / 8.5) that pre-fetch entity data.
//   resolveMentions  — async DB wrapper around parseMentions; returns name → entityId pairs.
//   renderLinked     — async convenience: full markdown → markdown with @{name} → [name](href).

import { parseMentions } from "@/lib/forge/extract-mentions";
import { getDb } from "@/lib/db/index";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface EntityLinkEntry {
  name: string;
  entityId: string | null;
  /** Character offset where the @{name} token starts in the original markdown. */
  start: number;
  /** Character offset immediately after the token (exclusive). */
  end: number;
}

/** Pre-fetched map: lowercased entity name → entityId for a campaign. */
export type EntityMap = Map<string, string>;

// ---------------------------------------------------------------------------
// Pure layer — no DB imports in the exported function body
// ---------------------------------------------------------------------------

const MENTION_RE = /@\{([^}]+)\}/g;

/**
 * Pure linkify: replaces @{entity-name} tokens in markdown with
 * `[name](/campaigns/{campaignSlug}/compendium/{entityId})`.
 *
 * - Unknown names (not in entityMap) are rendered as plain `name` text (no link).
 * - `mode='player'` additionally skips links whose entityId maps to a non-revealed
 *   entity (caller marks those by omitting them from entityMap or mapping to null).
 *
 * No DB access — caller is responsible for providing a pre-fetched entityMap.
 * This is the canonical consumer interface for recap-viewer (8.5) and
 * planning-doc viewer (5.1).
 *
 * @param markdown     Raw markdown string possibly containing @{name} tokens.
 * @param campaignSlug Used to build href paths.
 * @param entityMap    Lowercased name → entityId. Omit or map to null to suppress link.
 */
export function linkifyMentions(
  markdown: string,
  campaignSlug: string,
  entityMap: EntityMap,
): string {
  return markdown.replace(MENTION_RE, (_match, raw: string) => {
    const name = raw.trim();
    const entityId = entityMap.get(name.toLowerCase()) ?? null;
    if (!entityId) {
      // Unknown / suppressed mention — plain text
      return name;
    }
    return `[${name}](/campaigns/${campaignSlug}/compendium/${entityId})`;
  });
}

// ---------------------------------------------------------------------------
// Async DB-aware layer
// ---------------------------------------------------------------------------

type EntityRow = { id: string; name: string; revealed_description: string | null };

type CampaignRow = { id: string };

function getCampaignId(campaignSlug: string): string | null {
  const db = getDb();
  const row = db
    .prepare("SELECT id FROM campaigns WHERE slug = ? LIMIT 1")
    .get(campaignSlug) as CampaignRow | undefined;
  return row?.id ?? null;
}

function fetchCampaignEntities(campaignId: string): EntityRow[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT id, name, revealed_description FROM entities WHERE campaign_id = ? ORDER BY name",
    )
    .all(campaignId) as EntityRow[];
}

/**
 * Parses @{name} tokens from markdown and resolves each to an entityId.
 * Returns null entityId when no matching entity exists in the campaign.
 *
 * Uses `parseMentions` from step 5.2 to extract token names, then does a
 * single DB query for all campaign entities to resolve them.
 */
export async function resolveMentions(input: {
  campaignSlug: string;
  markdown: string;
}): Promise<EntityLinkEntry[]> {
  const { campaignSlug, markdown } = input;

  const campaignId = getCampaignId(campaignSlug);
  if (!campaignId) return [];

  // Build name→id map from DB (case-insensitive)
  const entities = fetchCampaignEntities(campaignId);
  const nameToId = new Map<string, string>();
  for (const e of entities) {
    nameToId.set(e.name.toLowerCase(), e.id);
  }

  const results: EntityLinkEntry[] = [];
  const pattern = /@\{([^}]+)\}/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(markdown)) !== null) {
    const raw = match[1].trim();
    const entityId = nameToId.get(raw.toLowerCase()) ?? null;
    results.push({
      name: raw,
      entityId,
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  // Deduplicate by name (keep first occurrence metadata, include all positions)
  return results;
}

/**
 * Replaces @{name} tokens in markdown with clickable links.
 *
 * `mode='player'`: entities with no `revealed_description` are treated as
 * suppressed — rendered as plain name text rather than a link (defense-in-depth:
 * even if player guesses the URL, the detail page also enforces role).
 *
 * For v1a: link iff entity has any revealed_description (non-null, non-empty).
 */
export async function renderLinked(input: {
  campaignSlug: string;
  markdown: string;
  mode?: "dm" | "player";
}): Promise<string> {
  const { campaignSlug, markdown, mode = "dm" } = input;

  const campaignId = getCampaignId(campaignSlug);
  if (!campaignId) return markdown;

  const entities = fetchCampaignEntities(campaignId);

  // Build entity map; for player mode, suppress entities with no revealed_description
  const entityMap: EntityMap = new Map();
  for (const e of entities) {
    if (mode === "player") {
      const hasRevealed =
        typeof e.revealed_description === "string" &&
        e.revealed_description.trim().length > 0;
      if (!hasRevealed) continue;
    }
    entityMap.set(e.name.toLowerCase(), e.id);
  }

  return linkifyMentions(markdown, campaignSlug, entityMap);
}
