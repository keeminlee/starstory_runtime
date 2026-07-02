// POST /api/campaigns/[campaignSlug]/search/reindex
// DM-only. Bulk re-populates the FTS5 index for the campaign.
// Call after bulk imports or to repair a stale search index.

import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/app/api/_utils";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { reindexCampaign } from "@/lib/chronicle/campaign-search";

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

export async function POST(
  _request: NextRequest,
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
    if (role !== "dm") {
      return NextResponse.json({ error: "Forbidden: DM only" }, { status: 403 });
    }

    const result = await reindexCampaign(campaignSlug);

    return NextResponse.json(
      { indexed: result.indexed, campaignSlug },
      { status: 200 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
