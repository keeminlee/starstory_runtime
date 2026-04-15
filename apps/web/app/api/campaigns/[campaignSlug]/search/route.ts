// GET /api/campaigns/[campaignSlug]/search?q=...
// Member-only. Returns FTS5 document hits and entity-name matches.
// hidden_description is never returned for player-role callers.

import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/app/api/_utils";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { search, searchEntities } from "@/lib/chronicle/campaign-search";

type RouteContext = {
  params: Promise<{ campaignSlug: string }>;
};

type CampaignRow = { id: string; slug: string };
type MemberRow = { role: "dm" | "player" };

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

function getMemberRole(
  campaignId: string,
  userId: string,
): "dm" | "player" | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT role FROM campaign_members WHERE campaign_id = ? AND user_id = ? LIMIT 1",
    )
    .get(campaignId, userId) as MemberRow | undefined;
  return row?.role ?? null;
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { campaignSlug } = await context.params;

    const authSession = await getAuthSession();
    if (!authSession?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = authSession.user.id;

    const campaign = getCampaignBySlug(campaignSlug);
    if (!campaign) {
      return NextResponse.json(
        { error: `Campaign not found: ${campaignSlug}` },
        { status: 404 },
      );
    }

    const role = getMemberRole(campaign.id, userId);
    if (!role) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const q = request.nextUrl.searchParams.get("q") ?? "";
    if (q.trim().length < 2) {
      return NextResponse.json(
        { error: "Query must be at least 2 characters" },
        { status: 400 },
      );
    }

    const [docResults, entityMatches] = await Promise.all([
      search({ campaignSlug, query: q }),
      searchEntities({ campaignSlug, query: q }),
    ]);

    // Players never see snippets that might contain hidden_description content.
    // The FTS index stores the file content (revealed text only for recaps; planning
    // docs are DM-visible by design — the compendium guard in sub-step 3 handles
    // that surface). No additional stripping needed here for doc snippets in v1a.
    // Entity results: revealed_description only (hidden_description already omitted
    // in searchEntities). DMs get the full entity list; players get the same shape
    // (hidden_description not exposed through this endpoint at all).

    return NextResponse.json(
      {
        results: docResults,
        entityMatches,
        meta: {
          query: q,
          campaignSlug,
          role,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
