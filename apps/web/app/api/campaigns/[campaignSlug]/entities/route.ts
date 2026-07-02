// Entities API — Forge sub-step 5.2
// GET  — list entities for a campaign (member-only)
//         ?sessionId=... filters to entities mentioned in that session
//         ?type=...     filters by entity type
//         Non-DM callers never receive hidden_description.
// POST — create entity (DM-only)
//         Body: { name, type, revealed_description, hidden_description? }

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import type { Entity, EntityType } from "@/lib/types/campaign";

type RouteContext = {
  params: Promise<{ campaignSlug: string }>;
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

const VALID_TYPES: EntityType[] = ["PC", "NPC", "location", "faction", "item"];

// ── GET ─────────────────────────────────────────────────────────────────────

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
  if (!role) return forbidden();

  const db = getDb();
  const { searchParams } = request.nextUrl;
  const sessionId = searchParams.get("sessionId");
  const typeFilter = searchParams.get("type") as EntityType | null;

  // DM sees hidden_description; players do not.
  const isDm = role === "dm";
  const hiddenCol = isDm ? ", e.hidden_description" : "";

  let sql: string;
  const bindings: unknown[] = [];

  if (sessionId) {
    // Return deduped entities referenced in entity_mentions for this session.
    sql = `
      SELECT DISTINCT e.id, e.campaign_id, e.name, e.type,
             e.revealed_description${hiddenCol},
             e.created_at, e.updated_at
      FROM entities e
      INNER JOIN entity_mentions em ON em.entity_id = e.id
      WHERE e.campaign_id = ?
        AND em.session_id = ?
    `;
    bindings.push(campaign.id, sessionId);
    if (typeFilter && VALID_TYPES.includes(typeFilter)) {
      sql += " AND e.type = ?";
      bindings.push(typeFilter);
    }
    sql += " ORDER BY e.name ASC";
  } else {
    sql = `
      SELECT e.id, e.campaign_id, e.name, e.type,
             e.revealed_description${hiddenCol},
             e.created_at, e.updated_at
      FROM entities e
      WHERE e.campaign_id = ?
    `;
    bindings.push(campaign.id);
    if (typeFilter && VALID_TYPES.includes(typeFilter)) {
      sql += " AND e.type = ?";
      bindings.push(typeFilter);
    }
    sql += " ORDER BY e.name ASC";
  }

  const rows = db.prepare(sql).all(...bindings) as Entity[];

  // Ensure hidden_description is null for non-DM (belt-and-suspenders).
  const entities = isDm
    ? rows
    : rows.map((r) => ({ ...r, hidden_description: null }));

  return NextResponse.json({ entities }, { status: 200 });
}

// ── POST ─────────────────────────────────────────────────────────────────────

export async function POST(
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

  let body: {
    name?: string;
    type?: string;
    revealed_description?: string;
    hidden_description?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return badRequest("Invalid JSON body");
  }

  const name = body.name?.trim();
  if (!name) return badRequest("name is required");

  const type = body.type as EntityType | undefined;
  if (!type || !VALID_TYPES.includes(type)) {
    return badRequest(`type must be one of: ${VALID_TYPES.join(", ")}`);
  }

  const db = getDb();
  const id = randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO entities (id, campaign_id, name, type, revealed_description, hidden_description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    campaign.id,
    name,
    type,
    body.revealed_description?.trim() ?? null,
    body.hidden_description?.trim() ?? null,
    now,
    now,
  );

  const entity: Entity = {
    id,
    campaign_id: campaign.id,
    name,
    type,
    revealed_description: body.revealed_description?.trim() ?? null,
    hidden_description: body.hidden_description?.trim() ?? null,
    created_at: now,
    updated_at: now,
  };

  return NextResponse.json({ entity }, { status: 201 });
}
