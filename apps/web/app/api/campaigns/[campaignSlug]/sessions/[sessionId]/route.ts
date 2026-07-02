// Per-session API — Forge sub-step 5.1
// GET   — fetch one session (member-only)
// PATCH — update session metadata: title (via planning doc), status (DM-only)
//         Status transitions: planned → completed only.

import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import type { Session, SessionStatus } from "@/lib/types/campaign";

type RouteContext = {
  params: Promise<{ campaignSlug: string; sessionId: string }>;
};

// ── helpers ────────────────────────────────────────────────────────────────

function unauthorized(): NextResponse {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function forbidden(): NextResponse {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

function notFound(msg = "Not found"): NextResponse {
  return NextResponse.json({ error: msg }, { status: 404 });
}

function badRequest(msg: string): NextResponse {
  return NextResponse.json({ error: msg }, { status: 400 });
}

function getCampaignBySlug(slug: string): { id: string } | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as { id: string } | undefined) ?? null
  );
}

function getSessionRow(
  sessionId: string,
  campaignId: string,
): Session | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, campaign_id, session_number, status, planning_doc_id, recap_doc_id, created_at, updated_at
         FROM sessions WHERE id = ? AND campaign_id = ? LIMIT 1`,
      )
      .get(sessionId, campaignId) as Session | undefined) ?? null
  );
}

// ── GET ─────────────────────────────────────────────────────────────────────

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, sessionId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (!role) return forbidden();

  const session = getSessionRow(sessionId, campaign.id);
  if (!session) return notFound("Session not found");

  return NextResponse.json({ session }, { status: 200 });
}

// ── PATCH ────────────────────────────────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, sessionId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  const session = getSessionRow(sessionId, campaign.id);
  if (!session) return notFound("Session not found");

  let body: { status?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return badRequest("Invalid JSON body");
  }

  const db = getDb();
  const now = new Date().toISOString();
  const updates: string[] = [];
  const values: unknown[] = [];

  if (body.status !== undefined) {
    if (body.status !== "completed") {
      return badRequest(
        "Invalid status transition. Only planned → completed is allowed.",
      );
    }
    if (session.status === "completed") {
      return badRequest("Session is already completed.");
    }
    updates.push("status = ?");
    values.push(body.status as SessionStatus);
  }

  if (updates.length === 0) {
    return badRequest("No updatable fields provided.");
  }

  updates.push("updated_at = ?");
  values.push(now, sessionId, campaign.id);

  db.prepare(
    `UPDATE sessions SET ${updates.join(", ")} WHERE id = ? AND campaign_id = ?`,
  ).run(...values);

  const updated = getSessionRow(sessionId, campaign.id);
  return NextResponse.json({ session: updated }, { status: 200 });
}
