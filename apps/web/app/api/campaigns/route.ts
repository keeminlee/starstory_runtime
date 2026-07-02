import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/app/api/_utils";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { createCampaign } from "@/lib/campaigns/createCampaign";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getCampaignsRoot(): string {
  return process.env.CAMPAIGNS_ROOT
    ? path.resolve(process.env.CAMPAIGNS_ROOT)
    : path.resolve(process.cwd(), "campaigns");
}

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

/**
 * Derive a URL-safe slug from a campaign name, then suffix-bump until unique.
 * Suffix strategy: append -2, -3, … until no collision in the campaigns table.
 */
function generateUniqueSlug(name: string): string {
  const db = getDb();
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "campaign";

  let candidate = base;
  let counter = 2;
  while (true) {
    const existing = db
      .prepare("SELECT id FROM campaigns WHERE slug = ?")
      .get(candidate);
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

/**
 * Infer doc_type for an imported file from its relative path.
 * Schema constraint: doc_type IN ('planning', 'recap').
 * Heuristic: planning/* → 'planning', recaps/* → 'recap', else → 'recap'.
 */
function inferDocType(relativePath: string): "planning" | "recap" {
  const normalized = relativePath.replace(/\\/g, "/").toLowerCase();
  if (normalized.startsWith("planning/")) return "planning";
  return "recap";
}

// ---------------------------------------------------------------------------
// GET /api/campaigns — list campaigns owned by the current user
// ---------------------------------------------------------------------------

export async function GET(_request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = getDb();
    const rows = db
      .prepare(
        `SELECT id, name, slug, owner, created_at, updated_at
         FROM campaigns
         WHERE owner = ?
         ORDER BY created_at DESC`,
      )
      .all(session.user.id);

    return NextResponse.json({ campaigns: rows }, { status: 200 });
  } catch (error) {
    return jsonError(error);
  }
}

// ---------------------------------------------------------------------------
// POST /api/campaigns — create a campaign (fresh or import)
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = request.headers.get("content-type") ?? "";

    // ── Branch A: multipart (import flow) ──────────────────────────────────
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();

      const name = (formData.get("name") as string | null)?.trim();
      if (!name) {
        return NextResponse.json({ error: "name is required" }, { status: 400 });
      }

      const slug = generateUniqueSlug(name);
      const { campaign } = createCampaign(session.user.id, name, slug);

      // Seed base folders
      const campaignsRoot = getCampaignsRoot();
      ensureDir(path.join(campaignsRoot, slug, "planning"));
      ensureDir(path.join(campaignsRoot, slug, "recaps"));

      // Write uploaded files
      const db = getDb();
      const now = new Date().toISOString();
      const files = formData.getAll("files") as File[];
      const relativePaths = formData.getAll("relativePaths") as string[];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file || typeof file === "string") continue;

        const relativePath = (relativePaths[i] as string | undefined) ?? file.name;
        const ext = path.extname(relativePath).toLowerCase();

        // Server-side guard: only .md and .txt
        if (ext !== ".md" && ext !== ".txt") continue;

        const absPath = path.join(campaignsRoot, slug, relativePath);
        ensureDir(path.dirname(absPath));
        const buffer = Buffer.from(await file.arrayBuffer());
        fs.writeFileSync(absPath, buffer);

        // Insert documents row
        const docType = inferDocType(relativePath);
        const title = path.basename(relativePath, ext);
        db.prepare(
          `INSERT INTO documents (id, session_id, title, doc_type, file_path, created_at, updated_at)
           VALUES (?, NULL, ?, ?, ?, ?, ?)`,
        ).run(randomUUID(), title, docType, absPath, now, now);
      }

      return NextResponse.json({ campaign }, { status: 201 });
    }

    // ── Branch B: JSON (new-campaign flow) ─────────────────────────────────
    const body = (await request.json()) as {
      name?: string;
      description?: string;
      slug?: string;
    };

    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }

    const slug = body.slug?.trim()
      ? generateUniqueSlugFrom(body.slug.trim())
      : generateUniqueSlug(name);

    const { campaign } = createCampaign(session.user.id, name, slug);

    // Seed initial folder structure
    const campaignsRoot = getCampaignsRoot();
    ensureDir(path.join(campaignsRoot, slug, "planning"));
    ensureDir(path.join(campaignsRoot, slug, "recaps"));

    return NextResponse.json({ campaign }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

/**
 * Like generateUniqueSlug but starts from a caller-supplied base
 * (used when the user edits the slug field themselves).
 */
function generateUniqueSlugFrom(base: string): string {
  const db = getDb();
  const sanitized = base
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "campaign";

  let candidate = sanitized;
  let counter = 2;
  while (true) {
    const existing = db
      .prepare("SELECT id FROM campaigns WHERE slug = ?")
      .get(candidate);
    if (!existing) return candidate;
    candidate = `${sanitized}-${counter}`;
    counter += 1;
  }
}
