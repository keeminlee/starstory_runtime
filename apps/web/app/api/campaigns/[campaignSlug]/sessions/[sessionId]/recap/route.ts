// Recap API — Chronicle sub-step 8.1
// POST (DM-only)   — triggers recap generation; idempotent (returns existing if already present)
// GET  (member)    — returns stored recap markdown + divergence JSON; 404 if absent
//
// Storage convention:
//   recap markdown  → {slug}/recaps/session_NN.md          doc_type = 'recap'
//   divergence JSON → {slug}/recaps/session_NN.divergence.json  doc_type = 'recap'
// Two doc rows, distinguished by file_path extension. No new doc_type value needed.

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { readMarkdown, writeMarkdown } from "@/lib/storage/campaign-fs";
import { readLatestTranscript, getSessionEntityList } from "@/lib/chronicle/transcript-ingest";
import { generateRecap } from "@/lib/chronicle/recap-generator";
import { extractEntityUpdates } from "@/lib/chronicle/entity-extractor";
import { parseDivergenceEnvelope } from "@/lib/chronicle/divergence-detector";
import type { DivergenceReport } from "@/lib/types/divergence";
import { EMPTY_DIVERGENCE_REPORT } from "@/lib/types/divergence";
import type { Document } from "@/lib/types/campaign";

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

function internalError(msg: string): NextResponse {
  return NextResponse.json({ error: msg }, { status: 500 });
}

type CampaignRow = { id: string; slug: string };
type SessionRow = {
  id: string;
  campaign_id: string;
  session_number: number;
  recap_doc_id: string | null;
  planning_doc_id: string | null;
};

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

function getSessionRow(sessionId: string, campaignId: string): SessionRow | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, campaign_id, session_number, recap_doc_id, planning_doc_id
         FROM sessions WHERE id = ? AND campaign_id = ? LIMIT 1`,
      )
      .get(sessionId, campaignId) as SessionRow | undefined) ?? null
  );
}

function getDocById(docId: string): Document | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT * FROM documents WHERE id = ? LIMIT 1")
      .get(docId) as Document | undefined) ?? null
  );
}

/** Find a divergence doc for this session by file_path suffix convention. */
function getDivergenceDoc(sessionId: string): Document | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT * FROM documents
         WHERE session_id = ? AND doc_type = 'recap' AND file_path LIKE '%.divergence.json'
         LIMIT 1`,
      )
      .get(sessionId) as Document | undefined) ?? null
  );
}

function recapFilename(sessionNumber: number): string {
  return `session_${String(sessionNumber).padStart(2, "0")}.md`;
}

function recapFilePath(sessionNumber: number): string {
  return `recaps/${recapFilename(sessionNumber)}`;
}

function divergenceFilename(sessionNumber: number): string {
  return `session_${String(sessionNumber).padStart(2, "0")}.divergence.json`;
}

function divergenceFilePath(sessionNumber: number): string {
  return `recaps/${divergenceFilename(sessionNumber)}`;
}

// ── POST — trigger recap generation (DM-only, idempotent) ─────────────────

export async function POST(
  _request: NextRequest,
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

  // Idempotency: if recap already exists, return existing doc IDs without re-billing.
  if (session.recap_doc_id) {
    const divDoc = getDivergenceDoc(sessionId);
    return NextResponse.json(
      {
        recap_doc_id: session.recap_doc_id,
        divergence_doc_id: divDoc?.id ?? null,
        cached: true,
      },
      { status: 200 },
    );
  }

  // Read transcript.
  const transcript = readLatestTranscript(sessionId);
  if (!transcript) {
    return badRequest("No transcript found for this session. Ingest a transcript first.");
  }

  // Read planning doc content.
  // planning docs use session_NN.md naming under planning/
  const planningFilename = `session_${String(session.session_number).padStart(2, "0")}.md`;
  const planningDocContent =
    readMarkdown(campaignSlug, "planning", planningFilename) ??
    "(No planning doc found for this session)";

  // Get session-scoped entity list (upgraded in sub-step 8.2 — uses entity_mentions).
  const entityListResult = getSessionEntityList(sessionId);
  const entityList = entityListResult.entities;

  // Call LLM.
  let result: { recapMarkdown: string; divergence: DivergenceReport };
  try {
    result = await generateRecap({
      campaignSlug,
      sessionId,
      transcript: transcript.rawText,
      planningDocContent,
      entityList,
    });
  } catch (err) {
    console.error("[recap/route] generateRecap failed:", err);
    return internalError("Recap generation failed. Check server logs.");
  }

  const now = new Date().toISOString();
  const recapDocId = randomUUID();
  const divergenceDocId = randomUUID();
  const sessionNum = session.session_number;

  const recapFp = recapFilePath(sessionNum);
  const divFp = divergenceFilePath(sessionNum);
  const recapFn = recapFilename(sessionNum);
  const divFn = divergenceFilename(sessionNum);
  const divergenceJson = JSON.stringify(result.divergence, null, 2);

  // Write files to disk.
  writeMarkdown(campaignSlug, "recaps", recapFn, result.recapMarkdown);
  // divergence.json sits in the same recaps folder — writeMarkdown is for .md but we
  // use the same directory convention; write it directly via the recaps folder.
  // writeMarkdown only accepts .md files conceptually, so we write the JSON as a
  // markdown-folder-rooted file using a raw write. campaign-fs doesn't restrict extension.
  writeMarkdown(
    campaignSlug,
    "recaps",
    divFn,
    divergenceJson,
  );

  // Persist to DB in a single transaction.
  const db = getDb();
  const run = db.transaction(() => {
    db.prepare(
      `INSERT INTO documents (id, session_id, title, doc_type, file_path, created_at, updated_at)
       VALUES (?, ?, ?, 'recap', ?, ?, ?)`,
    ).run(recapDocId, sessionId, `Session ${sessionNum} Recap`, recapFp, now, now);

    db.prepare(
      `INSERT INTO documents (id, session_id, title, doc_type, file_path, created_at, updated_at)
       VALUES (?, ?, ?, 'recap', ?, ?, ?)`,
    ).run(
      divergenceDocId,
      sessionId,
      `Session ${sessionNum} Divergence`,
      divFp,
      now,
      now,
    );

    db.prepare(
      `UPDATE sessions SET recap_doc_id = ?, updated_at = ? WHERE id = ?`,
    ).run(recapDocId, now, sessionId);
  });

  run();

  // Extract entity updates from the generated recap (non-blocking: failures logged, not thrown).
  let entityUpdatesCreated = 0;
  try {
    const extraction = await extractEntityUpdates({
      campaignSlug,
      sessionId,
      recapMarkdown: result.recapMarkdown,
      existingEntities: entityList,
    });

    const now2 = new Date().toISOString();
    const insertUpdate = db.prepare(
      `INSERT INTO entity_updates
         (id, campaign_id, session_id, update_kind, entity_id,
          suggested_name, suggested_type, suggested_revealed_description, suggested_hidden_description,
          status, created_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, 'pending', ?)`,
    );
    const insertDescUpdate = db.prepare(
      `INSERT INTO entity_updates
         (id, campaign_id, session_id, update_kind, entity_id,
          suggested_name, suggested_type, suggested_revealed_description, suggested_hidden_description,
          status, created_at)
       VALUES (?, ?, ?, 'description_update', ?, NULL, NULL, ?, NULL, 'pending', ?)`,
    );

    const insertAll = db.transaction(() => {
      for (const ne of extraction.new_entities) {
        insertUpdate.run(
          randomUUID(),
          campaign.id,
          sessionId,
          "new_entity",
          ne.name,
          ne.type,
          ne.revealed_description,
          ne.hidden_description ?? null,
          now2,
        );
        entityUpdatesCreated++;
      }
      for (const du of extraction.description_updates) {
        insertDescUpdate.run(
          randomUUID(),
          campaign.id,
          sessionId,
          du.entity_id,
          du.new_text,
          now2,
        );
        entityUpdatesCreated++;
      }
    });
    insertAll();
  } catch (err) {
    console.error("[recap/route] extractEntityUpdates failed (non-fatal):", err);
  }

  return NextResponse.json(
    {
      recap_doc_id: recapDocId,
      divergence_doc_id: divergenceDocId,
      cached: false,
      entity_updates_created: entityUpdatesCreated,
    },
    { status: 201 },
  );
}

// ── GET — fetch stored recap + divergence (member) ─────────────────────────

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

  if (!session.recap_doc_id) return notFound("No recap found for this session");

  const recapDoc = getDocById(session.recap_doc_id);
  if (!recapDoc) return notFound("Recap document record missing");

  // file_path stored in DB is relative, e.g. "recaps/session_01.md"
  // Extract folder + filename components.
  const recapParts = recapDoc.file_path.split("/");
  const recapFilenameStored = recapParts[recapParts.length - 1];
  const recapMarkdown =
    readMarkdown(campaignSlug, "recaps", recapFilenameStored) ?? "";

  // Read divergence.
  let divergence: DivergenceReport | null = null;
  const divDoc = getDivergenceDoc(sessionId);
  if (divDoc) {
    const divParts = divDoc.file_path.split("/");
    const divFilenameStored = divParts[divParts.length - 1];
    const divRaw = readMarkdown(campaignSlug, "recaps", divFilenameStored);
    if (divRaw) {
      divergence = parseDivergenceEnvelope(divRaw);
    }
  }

  return NextResponse.json(
    {
      recap: {
        docId: recapDoc.id,
        markdown: recapMarkdown,
      },
      divergence: divergence ?? EMPTY_DIVERGENCE_REPORT,
    },
    { status: 200 },
  );
}
