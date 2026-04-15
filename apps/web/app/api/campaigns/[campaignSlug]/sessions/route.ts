// Sessions CRUD API — Forge sub-step 5.1, dual-dispatch for backwards compat.
//
// GET behavior:
//   - If the slug exists in the Starstory `campaigns` table (caller is a
//     member), return `{ sessions: [...] }` in Forge shape (new v1a behavior).
//   - Otherwise, delegate to the legacy `getWebCampaignDetail` and return
//     `{ campaign: CampaignSummary }` — this is what the legacy unified
//     `/campaigns/[slug]/page.tsx` consumer expects. Without this fallback,
//     every pre-existing Discord-guild-backed campaign 404s after step 5.1's
//     replacement of this endpoint.
//
// POST behavior: Starstory-only. Legacy sessions are created by the Discord
// bot, not the web UI.
//
// No new migration — uses existing sessions + documents tables (step 2).

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { writeMarkdown } from "@/lib/storage/campaign-fs";
import {
  buildPlanningTemplate,
  planningDocFilename,
  planningDocPath,
} from "@/lib/forge/planning-template";
import { getWebCampaignDetail } from "@/lib/server/campaignReaders";
import type { Session } from "@/lib/types/campaign";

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

function getCampaignBySlug(slug: string): { id: string; slug: string } | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as { id: string; slug: string } | undefined) ?? null
  );
}

// ── GET ─────────────────────────────────────────────────────────────────────

function searchParamsToRecord(
  search: URLSearchParams,
): Record<string, string | string[] | undefined> {
  const out: Record<string, string | string[] | undefined> = {};
  for (const key of new Set(search.keys())) {
    const values = search.getAll(key);
    out[key] = values.length === 1 ? values[0] : values;
  }
  return out;
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);

  // Starstory path — v1a Forge shape
  if (campaign) {
    const role = await getRole(authSession.user.id, campaign.id);
    if (!role) return forbidden();

    const db = getDb();
    const rows = db
      .prepare(
        `SELECT id, campaign_id, session_number, status, planning_doc_id, recap_doc_id, created_at, updated_at
         FROM sessions
         WHERE campaign_id = ?
         ORDER BY session_number DESC`,
      )
      .all(campaign.id) as Session[];

    return NextResponse.json({ sessions: rows }, { status: 200 });
  }

  // Legacy fallback — preserves the pre-step-5.1 contract consumed by
  // `/campaigns/[slug]/page.tsx` via `getCampaignSessionsApi`.
  const searchParams = searchParamsToRecord(request.nextUrl.searchParams);
  const legacySummary = await getWebCampaignDetail({
    campaignSlug,
    searchParams,
  });
  if (!legacySummary) return notFound("Campaign not found");
  return NextResponse.json({ campaign: legacySummary }, { status: 200 });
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

  let body: { title?: string; session_number?: number };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return badRequest("Invalid JSON body");
  }

  const db = getDb();

  // Auto-increment: max(session_number) + 1, or 1 if no sessions yet.
  const maxRow = db
    .prepare(
      "SELECT COALESCE(MAX(session_number), 0) AS max_num FROM sessions WHERE campaign_id = ?",
    )
    .get(campaign.id) as { max_num: number };

  const sessionNumber =
    typeof body.session_number === "number" && body.session_number > 0
      ? body.session_number
      : maxRow.max_num + 1;

  const title = body.title?.trim() || `Session ${sessionNumber}`;

  const sessionId = randomUUID();
  const docId = randomUUID();
  const now = new Date().toISOString();

  const filename = planningDocFilename(sessionNumber);
  const filePath = planningDocPath(sessionNumber);
  const content = buildPlanningTemplate(sessionNumber, title);

  // Write markdown to disk before DB transaction (FS is not transactional).
  writeMarkdown(campaignSlug, "planning", filename, content);

  const run = db.transaction(() => {
    // Insert document row first (session FK references it).
    db.prepare(
      `INSERT INTO documents (id, session_id, title, doc_type, file_path, created_at, updated_at)
       VALUES (?, ?, ?, 'planning', ?, ?, ?)
       ON CONFLICT(file_path) DO UPDATE SET
         title = excluded.title,
         updated_at = excluded.updated_at`,
    ).run(docId, sessionId, title, filePath, now, now);

    // Insert session row with planning_doc_id linked.
    db.prepare(
      `INSERT INTO sessions (id, campaign_id, session_number, status, planning_doc_id, recap_doc_id, created_at, updated_at)
       VALUES (?, ?, ?, 'planned', ?, NULL, ?, ?)`,
    ).run(sessionId, campaign.id, sessionNumber, docId, now, now);
  });

  run();

  const newSession: Session = {
    id: sessionId,
    campaign_id: campaign.id,
    session_number: sessionNumber,
    status: "planned",
    planning_doc_id: docId,
    recap_doc_id: null,
    created_at: now,
    updated_at: now,
  };

  return NextResponse.json(
    {
      session: newSession,
      planning_doc: { id: docId, path: filePath, title },
    },
    { status: 201 },
  );
}
