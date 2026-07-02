// entity-updates/[updateId] route — Chronicle sub-step 8.2
// PATCH (DM-only): accept or reject a single entity_update row.
//
// Body: { action: 'accept' | 'reject' }
//
// On accept + new_entity:
//   1. Insert row in `entities` with suggested fields.
//   2. Insert row in `entity_mentions` linking entity to the session's recap doc.
//   3. Set entity_updates.entity_id, status='accepted', resolved_at.
//
// On accept + description_update:
//   1. Append suggested_revealed_description as a new paragraph to the existing entity's
//      revealed_description (or hidden_description if only that field is set).
//   2. Set status='accepted', resolved_at.
//
// On reject:
//   Set status='rejected', resolved_at. No entity write.

import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import type { EntityUpdate } from "@/lib/types/entity-update";

type RouteContext = {
  params: Promise<{ campaignSlug: string; updateId: string }>;
};

type CampaignRow = { id: string; slug: string };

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

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, slug FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

type EntityRow = {
  id: string;
  revealed_description: string | null;
  hidden_description: string | null;
};

type SessionRow = { id: string; recap_doc_id: string | null };

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) return unauthorized();

  const { campaignSlug, updateId } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) return notFound("Campaign not found");

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") return forbidden();

  let body: { action?: unknown };
  try {
    body = (await request.json()) as { action?: unknown };
  } catch {
    return badRequest("Invalid JSON body");
  }

  const action = body.action;
  if (action !== "accept" && action !== "reject") {
    return badRequest("action must be 'accept' or 'reject'");
  }

  const db = getDb();
  const updateRow = db
    .prepare(
      `SELECT * FROM entity_updates WHERE id = ? AND campaign_id = ? LIMIT 1`,
    )
    .get(updateId, campaign.id) as EntityUpdate | undefined;

  if (!updateRow) return notFound("Entity update not found");

  if (updateRow.status !== "pending") {
    return badRequest(`Update is already ${updateRow.status}`);
  }

  const now = new Date().toISOString();

  if (action === "reject") {
    db.prepare(
      `UPDATE entity_updates SET status = 'rejected', resolved_at = ? WHERE id = ?`,
    ).run(now, updateId);

    return NextResponse.json(
      { id: updateId, status: "rejected" },
      { status: 200 },
    );
  }

  // action === 'accept'
  if (updateRow.update_kind === "new_entity") {
    const newEntityId = randomUUID();

    // Find the recap doc for this session (to link entity_mention).
    const sessionRow = db
      .prepare(`SELECT id, recap_doc_id FROM sessions WHERE id = ? LIMIT 1`)
      .get(updateRow.session_id) as SessionRow | undefined;

    const acceptTx = db.transaction(() => {
      // 1. Insert into entities.
      db.prepare(
        `INSERT INTO entities
           (id, campaign_id, name, type, revealed_description, hidden_description, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        newEntityId,
        campaign.id,
        updateRow.suggested_name ?? "Unknown",
        updateRow.suggested_type ?? "NPC",
        updateRow.suggested_revealed_description ?? null,
        updateRow.suggested_hidden_description ?? null,
        now,
        now,
      );

      // 2. Insert entity_mention linking to the session (and recap doc if available).
      const mentionId = randomUUID();
      db.prepare(
        `INSERT INTO entity_mentions
           (id, campaign_id, entity_id, document_id, session_id, mention_kind, created_at)
         VALUES (?, ?, ?, ?, ?, 'recap', ?)`,
      ).run(
        mentionId,
        campaign.id,
        newEntityId,
        sessionRow?.recap_doc_id ?? null,
        updateRow.session_id,
        now,
      );

      // 3. Update the entity_updates row.
      db.prepare(
        `UPDATE entity_updates
         SET entity_id = ?, status = 'accepted', resolved_at = ?
         WHERE id = ?`,
      ).run(newEntityId, now, updateId);
    });

    acceptTx();

    return NextResponse.json(
      { id: updateId, status: "accepted", entity_id: newEntityId },
      { status: 200 },
    );
  }

  // update_kind === 'description_update'
  if (!updateRow.entity_id) {
    return badRequest("description_update row has no entity_id to update");
  }

  const targetEntity = db
    .prepare(`SELECT id, revealed_description, hidden_description FROM entities WHERE id = ? LIMIT 1`)
    .get(updateRow.entity_id) as EntityRow | undefined;

  if (!targetEntity) {
    return notFound("Target entity not found");
  }

  const appendText = updateRow.suggested_revealed_description ?? "";

  const updatedRevealed = targetEntity.revealed_description
    ? `${targetEntity.revealed_description}\n\n${appendText}`
    : appendText;

  db.transaction(() => {
    db.prepare(
      `UPDATE entities SET revealed_description = ?, updated_at = ? WHERE id = ?`,
    ).run(updatedRevealed, now, updateRow.entity_id);

    db.prepare(
      `UPDATE entity_updates SET status = 'accepted', resolved_at = ? WHERE id = ?`,
    ).run(now, updateId);
  })();

  return NextResponse.json(
    { id: updateId, status: "accepted", entity_id: updateRow.entity_id },
    { status: 200 },
  );
}
