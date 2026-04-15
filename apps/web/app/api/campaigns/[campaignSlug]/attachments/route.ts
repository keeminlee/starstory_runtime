// Attachments collection API — Forge sub-step 5.3
// POST — multipart upload of one or more image files (DM-only)
//         form fields: file(s), optional session_id, optional document_id
//         Accepts: image/png, image/jpeg, image/webp
//         Rejects: other MIME types → 415; files >25 MB → 413
// GET  — list attachments for this campaign (member), optional ?sessionId= / ?documentId= filter
//
// 25 MB limit is enforced per file. Documented here and in PROGRESS.md.

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { writeAsset } from "@/lib/storage/campaign-fs";
import type { Attachment, AttachmentMime } from "@/lib/types/campaign";

const ALLOWED_MIMES = new Set<string>([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

type RouteContext = {
  params: Promise<{ campaignSlug: string }>;
};

// ── helpers ─────────────────────────────────────────────────────────────────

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

function getCampaignBySlug(
  slug: string,
): { id: string; slug: string } | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as { id: string; slug: string } | undefined) ?? null
  );
}

// ── GET ──────────────────────────────────────────────────────────────────────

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

  const url = new URL(request.url);
  const sessionId = url.searchParams.get("sessionId");
  const documentId = url.searchParams.get("documentId");

  const db = getDb();
  let rows: Attachment[];

  if (sessionId) {
    rows = db
      .prepare(
        `SELECT id, campaign_id, session_id, document_id, filename, stored_path,
                mime_type, byte_size, uploaded_by, created_at
         FROM attachments WHERE campaign_id = ? AND session_id = ?
         ORDER BY created_at ASC`,
      )
      .all(campaign.id, sessionId) as Attachment[];
  } else if (documentId) {
    rows = db
      .prepare(
        `SELECT id, campaign_id, session_id, document_id, filename, stored_path,
                mime_type, byte_size, uploaded_by, created_at
         FROM attachments WHERE campaign_id = ? AND document_id = ?
         ORDER BY created_at ASC`,
      )
      .all(campaign.id, documentId) as Attachment[];
  } else {
    rows = db
      .prepare(
        `SELECT id, campaign_id, session_id, document_id, filename, stored_path,
                mime_type, byte_size, uploaded_by, created_at
         FROM attachments WHERE campaign_id = ?
         ORDER BY created_at ASC`,
      )
      .all(campaign.id) as Attachment[];
  }

  return NextResponse.json({ attachments: rows }, { status: 200 });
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("Expected multipart/form-data");
  }

  const sessionId = (formData.get("session_id") as string | null) || null;
  const documentId = (formData.get("document_id") as string | null) || null;

  if (!sessionId && !documentId) {
    return badRequest("At least one of session_id or document_id is required");
  }

  // Collect all file entries (field name "file" or "files").
  const fileEntries: File[] = [];
  for (const [, value] of formData.entries()) {
    if (value instanceof File) fileEntries.push(value);
  }

  if (fileEntries.length === 0) {
    return badRequest("No files provided");
  }

  const db = getDb();
  const now = new Date().toISOString();
  const inserted: Attachment[] = [];

  for (const file of fileEntries) {
    // MIME type check.
    const mime = file.type;
    if (!ALLOWED_MIMES.has(mime)) {
      return NextResponse.json(
        { error: `Unsupported media type: ${mime}. Accepted: image/png, image/jpeg, image/webp` },
        { status: 415 },
      );
    }

    // Size check.
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: `File too large: ${file.name} (${file.size} bytes). Max 25 MB.` },
        { status: 413 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Write to disk; writeAsset sanitizes the filename and returns stored_path.
    const { stored_path, byte_size } = writeAsset(
      campaignSlug,
      file.name,
      buffer,
    );

    const id = randomUUID();

    db.prepare(
      `INSERT INTO attachments
         (id, campaign_id, session_id, document_id, filename, stored_path, mime_type, byte_size, uploaded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      campaign.id,
      sessionId,
      documentId,
      file.name,
      stored_path,
      mime as AttachmentMime,
      byte_size,
      authSession.user.id,
      now,
    );

    inserted.push({
      id,
      campaign_id: campaign.id,
      session_id: sessionId,
      document_id: documentId,
      filename: file.name,
      stored_path,
      mime_type: mime as AttachmentMime,
      byte_size,
      uploaded_by: authSession.user.id,
      created_at: now,
    });
  }

  return NextResponse.json({ attachments: inserted }, { status: 201 });
}
