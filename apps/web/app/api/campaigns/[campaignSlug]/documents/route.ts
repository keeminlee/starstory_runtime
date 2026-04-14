// Documents CRUD API for a campaign's markdown files.
// GET  (no ?path)    — list all documents for the campaign
// GET  (?path=...)   — return raw markdown content for a single document
// POST               — create a new document (body: { path, content, title? })
// PUT                — update existing document (body: { path, content })
// DELETE (?path=...) — delete a document
//
// Auth: member-only for GET; DM-only for POST/PUT/DELETE.

import fs from "node:fs";
import nodePath from "node:path";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import {
  readMarkdown,
  writeMarkdown,
  listMarkdown,
  type CampaignFolder,
} from "@/lib/storage/campaign-fs";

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

/**
 * Derive the CampaignFolder from an arbitrary relative path.
 * Paths starting with "recaps/" map to "recaps"; everything else to "planning".
 */
function folderFromPath(relPath: string): CampaignFolder {
  if (relPath.startsWith("recaps/") || relPath.startsWith("recap/")) {
    return "recaps";
  }
  return "planning";
}

function filenameFromPath(relPath: string): string {
  const segments = relPath.replace(/\\/g, "/").split("/").filter(Boolean);
  return segments[segments.length - 1] ?? relPath;
}

function docTypeFromFolder(folder: CampaignFolder): "planning" | "recap" {
  return folder === "recaps" ? "recap" : "planning";
}

function titleFromFilename(filename: string): string {
  return filename.replace(/\.md$/i, "").replace(/[_-]/g, " ");
}

function folderSegment(folder: CampaignFolder): string {
  return folder === "recaps" ? "recaps" : "planning";
}

function getCampaignsRoot(): string {
  return process.env.CAMPAIGNS_ROOT
    ? nodePath.resolve(process.env.CAMPAIGNS_ROOT)
    : nodePath.resolve(process.cwd(), "campaigns");
}

// ── GET ─────────────────────────────────────────────────────────────────────

export async function GET(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { campaignSlug } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(session.user.id, campaign.id);
  if (!role) return forbidden();

  const rawPath = request.nextUrl.searchParams.get("path");

  if (rawPath) {
    // Single document — return raw markdown text
    const folder = folderFromPath(rawPath);
    const filename = filenameFromPath(rawPath);
    const content = readMarkdown(campaignSlug, folder, filename);
    if (content === null) return notFound("Document not found");
    return new NextResponse(content, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  // Document list — scan filesystem and augment with DB metadata where available.
  const db = getDb();
  const dbDocs = db
    .prepare(
      `SELECT d.id, d.title, d.doc_type, d.file_path
       FROM documents d
       LEFT JOIN sessions s ON s.id = d.session_id
       WHERE s.campaign_id = ? OR d.session_id IS NULL`,
    )
    .all(campaign.id) as Array<{
    id: string;
    title: string;
    doc_type: string;
    file_path: string;
  }>;

  const planningFiles = listMarkdown(campaignSlug, "planning").map((f) => ({
    path: `planning/${f}`,
    folder: "planning" as CampaignFolder,
    filename: f,
  }));
  const recapFiles = listMarkdown(campaignSlug, "recaps").map((f) => ({
    path: `recaps/${f}`,
    folder: "recaps" as CampaignFolder,
    filename: f,
  }));
  const fsFiles = [...planningFiles, ...recapFiles];

  const dbByPath = new Map(dbDocs.map((d) => [d.file_path, d]));

  const documents = fsFiles.map((f) => {
    const dbDoc = dbByPath.get(f.path) ?? null;
    return {
      path: f.path,
      title: dbDoc?.title ?? titleFromFilename(f.filename),
      doc_type: dbDoc?.doc_type ?? docTypeFromFolder(f.folder),
      id: dbDoc?.id ?? null,
    };
  });

  return NextResponse.json({ documents }, { status: 200 });
}

// ── POST ─────────────────────────────────────────────────────────────────────

export async function POST(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { campaignSlug } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(session.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  let body: { path?: string; content?: string; title?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return badRequest("Invalid JSON body");
  }

  const { path: relPath, content = "", title } = body;
  if (!relPath) return badRequest("Missing required field: path");

  const folder = folderFromPath(relPath);
  const filename = filenameFromPath(relPath);
  writeMarkdown(campaignSlug, folder, filename, content);

  const db = getDb();
  const docId = randomUUID();
  const resolvedTitle = title ?? titleFromFilename(filename);
  const docType = docTypeFromFolder(folder);
  const filePath = `${folderSegment(folder)}/${filename}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO documents (id, session_id, title, doc_type, file_path, created_at, updated_at)
     VALUES (?, NULL, ?, ?, ?, ?, ?)
     ON CONFLICT(file_path) DO UPDATE SET
       title = excluded.title,
       doc_type = excluded.doc_type,
       updated_at = excluded.updated_at`,
  ).run(docId, resolvedTitle, docType, filePath, now, now);

  return NextResponse.json(
    { document: { path: filePath, title: resolvedTitle, doc_type: docType } },
    { status: 201 },
  );
}

// ── PUT ──────────────────────────────────────────────────────────────────────

export async function PUT(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { campaignSlug } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(session.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  let body: { path?: string; content?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return badRequest("Invalid JSON body");
  }

  const { path: relPath, content = "" } = body;
  if (!relPath) return badRequest("Missing required field: path");

  const folder = folderFromPath(relPath);
  const filename = filenameFromPath(relPath);
  writeMarkdown(campaignSlug, folder, filename, content);

  const db = getDb();
  const docId = randomUUID();
  const docType = docTypeFromFolder(folder);
  const filePath = `${folderSegment(folder)}/${filename}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO documents (id, session_id, title, doc_type, file_path, created_at, updated_at)
     VALUES (?, NULL, ?, ?, ?, ?, ?)
     ON CONFLICT(file_path) DO UPDATE SET
       doc_type = excluded.doc_type,
       updated_at = excluded.updated_at`,
  ).run(docId, titleFromFilename(filename), docType, filePath, now, now);

  return NextResponse.json({ ok: true }, { status: 200 });
}

// ── DELETE ───────────────────────────────────────────────────────────────────

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { campaignSlug } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(session.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  const rawPath = request.nextUrl.searchParams.get("path");
  if (!rawPath) return badRequest("Missing required query param: path");

  const folder = folderFromPath(rawPath);
  const filename = filenameFromPath(rawPath);
  const filePath = `${folderSegment(folder)}/${filename}`;

  // Remove from DB first, then from disk
  const db = getDb();
  db.prepare("DELETE FROM documents WHERE file_path = ?").run(filePath);

  const absPath = nodePath.join(
    getCampaignsRoot(),
    campaignSlug,
    folderSegment(folder),
    filename,
  );
  if (fs.existsSync(absPath)) {
    fs.unlinkSync(absPath);
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
