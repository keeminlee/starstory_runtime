// Entity mentions API — Forge sub-step 5.2
// POST — create an entity_mentions row (DM-only)
//         Body: { document_id?, session_id?, mention_kind?, start_offset?, end_offset? }
//         At least one of document_id / session_id required.
// GET  — list mentions for an entity, optionally filtered by session or document (member)

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import type { EntityMentionRow } from "@/lib/forge/extract-mentions";

type RouteContext = {
  params: Promise<{ campaignSlug: string; entityId: string }>;
};

type MentionKind = "planning" | "recap" | "transcript";
const VALID_KINDS: MentionKind[] = ["planning", "recap", "transcript"];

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

// ── GET ─────────────────────────────────────────────────────────────────────

export async function GET(
  request: NextRequest,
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
  const { searchParams } = request.nextUrl;
  const sessionId = searchParams.get("sessionId");
  const documentId = searchParams.get("documentId");

  let sql =
    "SELECT * FROM entity_mentions WHERE entity_id = ? AND campaign_id = ?";
  const bindings: unknown[] = [entityId, campaign.id];

  if (sessionId) {
    sql += " AND session_id = ?";
    bindings.push(sessionId);
  }
  if (documentId) {
    sql += " AND document_id = ?";
    bindings.push(documentId);
  }
  sql += " ORDER BY created_at ASC";

  const mentions = db.prepare(sql).all(...bindings) as EntityMentionRow[];
  return NextResponse.json({ mentions }, { status: 200 });
}

// ── POST ─────────────────────────────────────────────────────────────────────

export async function POST(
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
    document_id?: string | null;
    session_id?: string | null;
    mention_kind?: string;
    start_offset?: number | null;
    end_offset?: number | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return badRequest("Invalid JSON body");
  }

  const documentId = body.document_id ?? null;
  const sessionId = body.session_id ?? null;

  if (!documentId && !sessionId) {
    return badRequest("At least one of document_id or session_id is required");
  }

  const mentionKind = (body.mention_kind ?? "planning") as MentionKind;
  if (!VALID_KINDS.includes(mentionKind)) {
    return badRequest(`mention_kind must be one of: ${VALID_KINDS.join(", ")}`);
  }

  // Verify entity belongs to this campaign.
  const db = getDb();
  const entity = db
    .prepare("SELECT id FROM entities WHERE id = ? AND campaign_id = ? LIMIT 1")
    .get(entityId, campaign.id) as { id: string } | undefined;
  if (!entity) return notFound("Entity not found");

  const id = randomUUID();
  const createdAt = Date.now();

  // Upsert semantics: if (entity_id, document_id, session_id, mention_kind) already
  // exists, return the existing row rather than inserting a duplicate.
  const existing = db
    .prepare(
      `SELECT id FROM entity_mentions
       WHERE entity_id = ? AND campaign_id = ?
         AND (document_id IS ? OR (document_id IS NULL AND ? IS NULL))
         AND (session_id  IS ? OR (session_id  IS NULL AND ? IS NULL))
         AND mention_kind = ?
       LIMIT 1`,
    )
    .get(
      entityId,
      campaign.id,
      documentId,
      documentId,
      sessionId,
      sessionId,
      mentionKind,
    ) as { id: string } | undefined;

  if (existing) {
    const row = db
      .prepare("SELECT * FROM entity_mentions WHERE id = ? LIMIT 1")
      .get(existing.id) as EntityMentionRow;
    return NextResponse.json({ mention: row, created: false }, { status: 200 });
  }

  db.prepare(
    `INSERT INTO entity_mentions
       (id, campaign_id, entity_id, document_id, session_id, mention_kind, start_offset, end_offset, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    campaign.id,
    entityId,
    documentId,
    sessionId,
    mentionKind,
    body.start_offset ?? null,
    body.end_offset ?? null,
    createdAt,
  );

  const mention = db
    .prepare("SELECT * FROM entity_mentions WHERE id = ? LIMIT 1")
    .get(id) as EntityMentionRow;

  return NextResponse.json({ mention, created: true }, { status: 201 });
}
