// Entity detail API — Forge sub-step 5.2 + Chronicle sub-step 8.3
// GET   — fetch one entity + history (member-only); non-DM callers never receive
//         hidden_description at the SQL layer (defense-in-depth layer 1 of 3).
// PATCH — update entity fields (DM-only)
// DELETE — remove entity (DM-only)

import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { getEntityHistory } from "@/lib/chronicle/entity-history";
import type { Entity, EntityType } from "@/lib/types/campaign";

type RouteContext = {
  params: Promise<{ campaignSlug: string; entityId: string }>;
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
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, entityId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (!role) return forbidden();

  const db = getDb();
  const isDm = role === "dm";

  // Defense-in-depth layer 1: hidden_description is excluded from SELECT for non-DM callers.
  const hiddenCol = isDm ? ", hidden_description" : "";

  const row = db
    .prepare(
      `SELECT id, campaign_id, name, type, revealed_description${hiddenCol}, created_at, updated_at
       FROM entities
       WHERE id = ? AND campaign_id = ?
       LIMIT 1`,
    )
    .get(entityId, campaign.id) as Entity | undefined;

  if (!row) return notFound("Entity not found");

  // Belt-and-suspenders: ensure hidden_description is null for non-DM even if somehow selected.
  const entity: Entity = isDm ? row : { ...row, hidden_description: null };

  // Load history (snapshots + appearances) for the wiki view.
  const history = getEntityHistory(entityId);
  const snapshots = history?.snapshots ?? [];
  const appearances = history?.appearances ?? [];

  // Strip hidden_description from the history entity row (history.entity is the same row,
  // but getEntityHistory always loads it with hidden_description — strip for non-DM).
  const responseEntity = isDm
    ? entity
    : { ...entity, hidden_description: null };

  return NextResponse.json({ entity: responseEntity, snapshots, appearances }, { status: 200 });
}

// ── PATCH ─────────────────────────────────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, entityId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  let body: {
    name?: string;
    type?: string;
    revealed_description?: string | null;
    hidden_description?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return badRequest("Invalid JSON body");
  }

  if (body.type !== undefined && !VALID_TYPES.includes(body.type as EntityType)) {
    return badRequest(`type must be one of: ${VALID_TYPES.join(", ")}`);
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM entities WHERE id = ? AND campaign_id = ? LIMIT 1")
    .get(entityId, campaign.id) as { id: string } | undefined;
  if (!existing) return notFound("Entity not found");

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE entities
     SET name                 = COALESCE(?, name),
         type                 = COALESCE(?, type),
         revealed_description = CASE WHEN ? IS NOT NULL THEN ? ELSE revealed_description END,
         hidden_description   = CASE WHEN ? IS NOT NULL THEN ? ELSE hidden_description END,
         updated_at           = ?
     WHERE id = ? AND campaign_id = ?`,
  ).run(
    body.name?.trim() ?? null,
    body.type ?? null,
    body.revealed_description !== undefined ? 1 : null,
    body.revealed_description?.trim() ?? null,
    body.hidden_description !== undefined ? 1 : null,
    body.hidden_description?.trim() ?? null,
    now,
    entityId,
    campaign.id,
  );

  const updated = db
    .prepare(
      `SELECT id, campaign_id, name, type, revealed_description, hidden_description, created_at, updated_at
       FROM entities WHERE id = ? LIMIT 1`,
    )
    .get(entityId) as Entity;

  return NextResponse.json({ entity: updated }, { status: 200 });
}

// ── DELETE ─────────────────────────────────────────────────────────────────────

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, entityId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  const db = getDb();
  const result = db
    .prepare("DELETE FROM entities WHERE id = ? AND campaign_id = ?")
    .run(entityId, campaign.id);

  if (result.changes === 0) return notFound("Entity not found");
  return NextResponse.json({ deleted: true }, { status: 200 });
}
