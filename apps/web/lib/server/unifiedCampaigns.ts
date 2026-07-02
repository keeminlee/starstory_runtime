// unifiedCampaigns.ts
// Facade that merges legacy meepo-bot (Discord-guild-backed) campaigns with
// new Starstory campaigns (from the Starstory SQLite tables). Used by dashboard,
// /campaigns index, and the top-level campaign resolver so the two data sources
// can coexist without either side having to know about the other.
//
// Zero edits to either source are required — legacy pulls through
// `getWebDashboardModel`; Starstory pulls through `getDb()`.

import { getDb } from "@/lib/db/index";
import { getWebDashboardModel } from "@/lib/server/campaignReaders";
import type { CampaignSummary } from "@/lib/types";

export type CampaignSource = "legacy" | "starstory";

export interface UnifiedCampaign {
  source: CampaignSource;
  slug: string;
  name: string;
  description: string;
  sessionCount: number;
  /** ISO timestamp (or null) of the most recent session activity. */
  lastActivityAt: string | null;
  /** Destination URL — legacy slugs keep `?guild_id=`, Starstory slugs go to workspace. */
  href: string;
  // Legacy-only
  guildId?: string | null;
  guildName?: string;
  guildIconUrl?: string | null;
  // Starstory-only
  starstoryId?: string;
  ownerDiscordId?: string;
}

// ---------------------------------------------------------------------------
// Internal types (matching Starstory schema from migration 001)
// ---------------------------------------------------------------------------

interface StarstoryCampaignRow {
  id: string;
  slug: string;
  name: string;
  owner: string;
  created_at: string;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// Mapping helpers (pure — exported for testing)
// ---------------------------------------------------------------------------

export function legacyToUnified(c: CampaignSummary): UnifiedCampaign {
  const href = c.guildId
    ? `/campaigns/${encodeURIComponent(c.slug)}?guild_id=${encodeURIComponent(c.guildId)}`
    : `/campaigns/${encodeURIComponent(c.slug)}`;

  return {
    source: "legacy",
    slug: c.slug,
    name: c.name,
    description: c.description,
    sessionCount: c.sessionCount,
    lastActivityAt: c.lastSessionDate,
    href,
    guildId: c.guildId,
    guildName: c.guildName,
    guildIconUrl: c.guildIconUrl ?? null,
  };
}

export function starstoryToUnified(
  row: StarstoryCampaignRow,
  sessionCount: number,
  lastActivityAt: string | null,
): UnifiedCampaign {
  return {
    source: "starstory",
    slug: row.slug,
    name: row.name,
    description: `${sessionCount} session${sessionCount === 1 ? "" : "s"}`,
    sessionCount,
    lastActivityAt,
    href: `/campaigns/${encodeURIComponent(row.slug)}/workspace`,
    starstoryId: row.id,
    ownerDiscordId: row.owner,
  };
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

function queryStarstoryCampaignsForUser(userId: string): UnifiedCampaign[] {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT c.id, c.slug, c.name, c.owner, c.created_at, c.updated_at
         FROM campaigns c
         INNER JOIN campaign_members m ON m.campaign_id = c.id
         WHERE m.user_id = ?
         ORDER BY c.updated_at DESC`,
      )
      .all(userId) as StarstoryCampaignRow[];

    return rows.map((row) => {
      const countRow = db
        .prepare(
          "SELECT COUNT(*) AS n FROM sessions WHERE campaign_id = ?",
        )
        .get(row.id) as { n: number };
      const lastRow = db
        .prepare(
          "SELECT MAX(updated_at) AS last FROM sessions WHERE campaign_id = ?",
        )
        .get(row.id) as { last: string | null };
      return starstoryToUnified(row, countRow.n, lastRow.last);
    });
  } catch (error) {
    // Fail open — legacy campaigns still render if Starstory DB is unavailable.
    console.warn(
      "[unifiedCampaigns] Starstory DB unavailable — proceeding with legacy only:",
      error instanceof Error ? error.message : String(error),
    );
    return [];
  }
}

function queryStarstoryCampaignBySlug(
  slug: string,
  userId: string,
): UnifiedCampaign | null {
  try {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT c.id, c.slug, c.name, c.owner, c.created_at, c.updated_at
         FROM campaigns c
         INNER JOIN campaign_members m ON m.campaign_id = c.id
         WHERE c.slug = ? AND m.user_id = ?
         LIMIT 1`,
      )
      .get(slug, userId) as StarstoryCampaignRow | undefined;

    if (!row) return null;

    const countRow = db
      .prepare("SELECT COUNT(*) AS n FROM sessions WHERE campaign_id = ?")
      .get(row.id) as { n: number };
    const lastRow = db
      .prepare(
        "SELECT MAX(updated_at) AS last FROM sessions WHERE campaign_id = ?",
      )
      .get(row.id) as { last: string | null };

    return starstoryToUnified(row, countRow.n, lastRow.last);
  } catch (error) {
    console.warn(
      "[unifiedCampaigns] Starstory slug lookup failed:",
      error instanceof Error ? error.message : String(error),
    );
    return null;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Merged campaign list, Starstory first (new active work) then legacy.
 *
 * @param userId - Discord user id of the signed-in user. Pass null if the
 *                 caller only needs the legacy slice (e.g. anonymous demo).
 */
export async function listAllCampaigns(
  userId: string | null,
  opts?: {
    searchParams?: Record<string, string | string[] | undefined>;
  },
): Promise<UnifiedCampaign[]> {
  const legacyModel = await getWebDashboardModel({
    searchParams: opts?.searchParams,
  });
  const legacyCampaigns = legacyModel.campaigns
    .filter((c) => c.type !== "system")
    .map(legacyToUnified);

  const starstoryCampaigns = userId
    ? queryStarstoryCampaignsForUser(userId)
    : [];

  return [...starstoryCampaigns, ...legacyCampaigns];
}

/**
 * Resolve a campaign by slug across both sources.
 *
 * Starstory takes precedence on slug collision (first-match wins on the new
 * source). Returns null if the slug is unknown to both.
 */
export async function getCampaignBySlug(
  slug: string,
  userId: string | null,
  opts?: {
    searchParams?: Record<string, string | string[] | undefined>;
  },
): Promise<UnifiedCampaign | null> {
  if (userId) {
    const starstoryMatch = queryStarstoryCampaignBySlug(slug, userId);
    if (starstoryMatch) return starstoryMatch;
  }

  const legacyModel = await getWebDashboardModel({
    searchParams: opts?.searchParams,
  });
  const match = legacyModel.campaigns.find((c) => c.slug === slug);
  return match ? legacyToUnified(match) : null;
}
