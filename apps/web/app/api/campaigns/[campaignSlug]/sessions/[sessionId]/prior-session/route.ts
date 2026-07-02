// prior-session route — Chronicle sub-step 8.5
//
// GET — returns PriorSessionInsights for the given sessionId.
// Auth: DM-only (only the DM needs prior-session feedback in the Forge planner).
// Returns 200 with { insights } (possibly null) or 403/401/404.
//
// This is a thin wrapper around getPriorSessionInsights from lib/chronicle/prior-session.ts.
// No LLM calls, no side effects — pure DB read.

import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { getPriorSessionInsights } from "@/lib/chronicle/prior-session";

type RouteContext = {
  params: Promise<{ campaignSlug: string; sessionId: string }>;
};

type CampaignRow = { id: string };

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { campaignSlug, sessionId } = await context.params;

  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const insights = getPriorSessionInsights(sessionId);

  return NextResponse.json({ insights }, { status: 200 });
}
