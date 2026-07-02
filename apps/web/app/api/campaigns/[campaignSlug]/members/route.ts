// Campaign members API — list and invite members for a campaign.
// GET  /api/campaigns/[campaignSlug]/members — list all members (member-only).
// POST /api/campaigns/[campaignSlug]/members — invite by Discord user id (DM-only).
//
// Scope note: invite via shareable link (token generation/expiry) is NOT
// implemented — alpha scope accepts Discord-ID-only invite. Noted in PROGRESS.md.

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/app/api/_utils";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";

type RouteContext = {
  params: Promise<{ campaignSlug: string }>;
};

type CampaignRow = { id: string; name: string; slug: string; owner: string };
type MemberRow = {
  id: string;
  campaign_id: string;
  user_id: string;
  role: "dm" | "player";
  invited_by: string | null;
  created_at: string;
};

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, name, slug, owner FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

function getMemberRole(campaignId: string, userId: string): "dm" | "player" | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT role FROM campaign_members WHERE campaign_id = ? AND user_id = ? LIMIT 1",
    )
    .get(campaignId, userId) as Pick<MemberRow, "role"> | undefined;
  return row?.role ?? null;
}

// GET — list all members of the campaign (any member may call this).
export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { campaignSlug } = await context.params;
    const session = await getAuthSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const campaign = getCampaignBySlug(campaignSlug);
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    const callerRole = getMemberRole(campaign.id, session.user.id);
    if (!callerRole) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const db = getDb();
    const members = db
      .prepare(
        `SELECT id, campaign_id, user_id, role, invited_by, created_at
         FROM campaign_members
         WHERE campaign_id = ?
         ORDER BY created_at ASC`,
      )
      .all(campaign.id) as MemberRow[];

    return NextResponse.json({ members }, { status: 200 });
  } catch (error) {
    return jsonError(error);
  }
}

// POST — invite a user by Discord user id (DM-only).
// Body: { userId: string; role: "dm" | "player" }
export async function POST(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { campaignSlug } = await context.params;
    const session = await getAuthSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const campaign = getCampaignBySlug(campaignSlug);
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    const callerRole = getMemberRole(campaign.id, session.user.id);
    if (callerRole !== "dm") {
      return NextResponse.json({ error: "Forbidden: DM-only action" }, { status: 403 });
    }

    const body = (await request.json()) as { userId?: unknown; role?: unknown };
    const targetUserId = typeof body.userId === "string" ? body.userId.trim() : "";
    const targetRole = body.role === "dm" || body.role === "player" ? body.role : null;

    if (!targetUserId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }
    if (!targetRole) {
      return NextResponse.json(
        { error: "role must be 'dm' or 'player'" },
        { status: 400 },
      );
    }

    const db = getDb();
    const memberId = randomUUID();
    const now = new Date().toISOString();

    try {
      db.prepare(
        `INSERT INTO campaign_members (id, campaign_id, user_id, role, invited_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(memberId, campaign.id, targetUserId, targetRole, session.user.id, now);
    } catch (insertErr) {
      // Unique constraint violation — user already a member.
      const msg = insertErr instanceof Error ? insertErr.message : String(insertErr);
      if (msg.toLowerCase().includes("unique")) {
        return NextResponse.json(
          { error: "User is already a member of this campaign" },
          { status: 409 },
        );
      }
      throw insertErr;
    }

    const member: MemberRow = {
      id: memberId,
      campaign_id: campaign.id,
      user_id: targetUserId,
      role: targetRole,
      invited_by: session.user.id,
      created_at: now,
    };

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
