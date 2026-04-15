// Attachment single-resource API — Forge sub-step 5.3
// GET    — stream file bytes with correct Content-Type (member read)
// DELETE — remove DB row + unlink file from disk (DM-only)

import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { resolveStoredAssetPath, deleteAsset } from "@/lib/storage/campaign-fs";
import type { Attachment } from "@/lib/types/campaign";

type RouteContext = {
  params: Promise<{ campaignSlug: string; attachmentId: string }>;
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

function getCampaignBySlug(slug: string): { id: string } | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as { id: string } | undefined) ?? null
  );
}

function getAttachmentRow(
  attachmentId: string,
  campaignId: string,
): Attachment | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, campaign_id, session_id, document_id, filename, stored_path,
                mime_type, byte_size, uploaded_by, created_at
         FROM attachments WHERE id = ? AND campaign_id = ? LIMIT 1`,
      )
      .get(attachmentId, campaignId) as Attachment | undefined) ?? null
  );
}

// ── GET ──────────────────────────────────────────────────────────────────────

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, attachmentId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (!role) return forbidden();

  const attachment = getAttachmentRow(attachmentId, campaign.id);
  if (!attachment) return notFound("Attachment not found");

  const absPath = resolveStoredAssetPath(attachment.stored_path);

  // Read via Node fs — import dynamically to avoid bundler issues.
  const { readFileSync, existsSync } = await import("node:fs");
  if (!existsSync(absPath)) return notFound("Asset file missing from disk");

  const bytes = readFileSync(absPath);

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": attachment.mime_type,
      "Content-Length": String(bytes.length),
      "Cache-Control": "private, max-age=86400",
      "Content-Disposition": `inline; filename="${attachment.filename}"`,
    },
  });
}

// ── DELETE ───────────────────────────────────────────────────────────────────

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, attachmentId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  const attachment = getAttachmentRow(attachmentId, campaign.id);
  if (!attachment) return notFound("Attachment not found");

  // Remove file from disk first (best-effort; DB row is the truth).
  deleteAsset(attachment.stored_path);

  // Remove DB row.
  const db = getDb();
  db.prepare("DELETE FROM attachments WHERE id = ?").run(attachmentId);

  return new NextResponse(null, { status: 204 });
}
