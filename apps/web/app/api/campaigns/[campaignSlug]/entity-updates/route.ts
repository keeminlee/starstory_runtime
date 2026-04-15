// entity-updates route — Chronicle sub-step 8.2
// GET (DM-only): list entity_updates for a campaign.
//   Optional query params: ?sessionId=<id>  ?status=pending|accepted|rejected
//
// POST is not supported here — creation happens exclusively in the recap pipeline.

import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import type { EntityUpdate } from "@/lib/types/entity-update";

type RouteContext = {
  params: Promise<{ campaignSlug: string }>;
};

type CampaignRow = { id: string; slug: string };

function unauthorized(): NextResponse {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function forbidden(): NextResponse {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

function notFound(msg = "Not found"): NextResponse {
  return NextResponse.json({ error: msg }, { status: 404 });
}

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  const { searchParams } = new URL(request.url);
  const sessionIdFilter = searchParams.get("sessionId");
  const statusFilter = searchParams.get("status");

  const db = getDb();

  let sql = `SELECT * FROM entity_updates WHERE campaign_id = ?`;
  const args: unknown[] = [campaign.id];

  if (sessionIdFilter) {
    sql += ` AND session_id = ?`;
    args.push(sessionIdFilter);
  }

  if (statusFilter) {
    const valid = ["pending", "accepted", "rejected"];
    if (!valid.includes(statusFilter)) {
      return NextResponse.json(
        { error: `Invalid status filter. Must be one of: ${valid.join(", ")}` },
        { status: 400 },
      );
    }
    sql += ` AND status = ?`;
    args.push(statusFilter);
  }

  sql += ` ORDER BY created_at DESC`;

  const rows = db.prepare(sql).all(...args) as EntityUpdate[];

  return NextResponse.json({ entity_updates: rows }, { status: 200 });
}
