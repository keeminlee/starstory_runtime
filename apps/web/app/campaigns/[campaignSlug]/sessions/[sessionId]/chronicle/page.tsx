// Chronicle session view — Chronicle sub-step 8.5
//
// Server component. Auth: member for read (player sees recap + compendium links;
// DM additionally sees EntityUpdates review panel).
//
// Composes:
//   - Header: session number + title + status
//   - <RecapViewer /> — rendered recap markdown with entity links
//   - <DivergenceReport /> — only when divergence data is present
//   - <EntityUpdates /> — DM-only
//   - "Back to plan" link → Forge plan page
//
// Data loading:
//   - Session row from DB
//   - Recap markdown from campaign-fs via recap_doc_id
//   - Divergence JSON from campaign-fs via documents table
//   - resolveMentions() builds entity link map for RecapViewer

import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db/index";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getRole } from "@/lib/auth/campaign-roles";
import { readMarkdown } from "@/lib/storage/campaign-fs";
import { parseDivergenceEnvelope } from "@/lib/chronicle/divergence-detector";
import { renderLinked } from "@/lib/chronicle/entity-links";
import type { EntityMap } from "@/lib/chronicle/entity-links";
import type { DivergenceReport } from "@/lib/types/divergence";
import { RecapViewer } from "@/components/chronicle/recap-viewer";
import { DivergenceReport as DivergenceReportComponent } from "@/components/chronicle/divergence-report";
import { EntityUpdates } from "@/components/chronicle/entity-updates";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string; sessionId: string }>;
};

// ---------------------------------------------------------------------------
// DB helpers
// ---------------------------------------------------------------------------

type CampaignRow = { id: string; name: string; slug: string };
type SessionRow = {
  id: string;
  campaign_id: string;
  session_number: number;
  status: string;
  recap_doc_id: string | null;
  planning_doc_id: string | null;
};
type DocumentRow = { id: string; file_path: string; title: string };

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, name, slug FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

function getSessionRow(
  sessionId: string,
  campaignId: string,
): SessionRow | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, campaign_id, session_number, status, recap_doc_id, planning_doc_id
         FROM sessions WHERE id = ? AND campaign_id = ? LIMIT 1`,
      )
      .get(sessionId, campaignId) as SessionRow | undefined) ?? null
  );
}

function getDocById(docId: string): DocumentRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, file_path, title FROM documents WHERE id = ? LIMIT 1")
      .get(docId) as DocumentRow | undefined) ?? null
  );
}

function getDivergenceDoc(sessionId: string): DocumentRow | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, file_path, title FROM documents
         WHERE session_id = ? AND doc_type = 'recap' AND file_path LIKE '%.divergence.json'
         LIMIT 1`,
      )
      .get(sessionId) as DocumentRow | undefined) ?? null
  );
}

// ---------------------------------------------------------------------------
// Status label
// ---------------------------------------------------------------------------

function statusLabel(status: string): string {
  if (status === "planned") return "Planned";
  if (status === "completed") return "Completed";
  if (status === "in_progress") return "In Progress";
  return status;
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default async function ChronicleSessionPage({ params }: PageProps) {
  const { campaignSlug, sessionId } = await params;

  // Auth
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) {
    redirect(
      `/api/auth/signin/discord?callbackUrl=/campaigns/${campaignSlug}/sessions/${sessionId}/chronicle`,
    );
  }

  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) notFound();

  const role = await getRole(authSession.user.id, campaign.id);
  if (!role) notFound(); // not a member

  const isDM = role === "dm";

  const session = getSessionRow(sessionId, campaign.id);
  if (!session) notFound();

  // ---------------------------------------------------------------------------
  // Load recap markdown
  // ---------------------------------------------------------------------------

  let recapMarkdown: string | null = null;
  if (session.recap_doc_id) {
    const recapDoc = getDocById(session.recap_doc_id);
    if (recapDoc) {
      const parts = recapDoc.file_path.split("/");
      const filename = parts[parts.length - 1];
      recapMarkdown = readMarkdown(campaignSlug, "recaps", filename);
    }
  }

  // ---------------------------------------------------------------------------
  // Load divergence JSON (optional)
  // ---------------------------------------------------------------------------

  let divergence: DivergenceReport | null = null;
  if (session.recap_doc_id) {
    const divDoc = getDivergenceDoc(sessionId);
    if (divDoc) {
      const parts = divDoc.file_path.split("/");
      const filename = parts[parts.length - 1];
      const rawJson = readMarkdown(campaignSlug, "recaps", filename);
      if (rawJson) {
        divergence = parseDivergenceEnvelope(rawJson);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Build entity link map for RecapViewer (role-aware)
  // renderLinked already handles player/dm suppression; we extract the map here
  // by calling the DB-aware layer and re-using its logic via renderLinked.
  // For efficiency we use renderLinked only to get the processed markdown, then
  // pass the result directly to RecapViewer without a second pass.
  // ---------------------------------------------------------------------------

  let linkedMarkdown = recapMarkdown ?? "";
  const entityLinkMap: EntityMap = new Map();

  if (recapMarkdown) {
    // renderLinked returns processed markdown; we also need the entity map for
    // RecapViewer's pure linkifyMentions call. To avoid double-processing, we
    // pass the already-linked markdown to RecapViewer with an empty map (the
    // links are already baked in by renderLinked on the server).
    linkedMarkdown = await renderLinked({
      campaignSlug,
      markdown: recapMarkdown,
      mode: isDM ? "dm" : "player",
    });
  }

  // "Back to plan" href
  const forgePlanHref = `/campaigns/${campaignSlug}/forge`;

  return (
    <main className="mx-auto max-w-4xl space-y-8 py-8 px-4">
      {/* Header */}
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Session {session.session_number}
            </p>
            <h1 className="text-2xl font-bold text-foreground">
              {campaign.name} — Chronicle
            </h1>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {statusLabel(session.status)}
          </span>
        </div>
      </header>

      {/* Recap section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold border-b border-border pb-2">
          Recap
        </h2>
        {recapMarkdown ? (
          <RecapViewer
            campaignSlug={campaignSlug}
            sessionId={sessionId}
            recapMarkdown={linkedMarkdown}
            entityLinkMap={entityLinkMap}
            isDM={isDM}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-border p-8 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              No recap has been generated for this session yet.
            </p>
            {isDM && (
              <p className="text-xs text-muted-foreground">
                Go to the recap API to trigger generation after a transcript has
                been ingested.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Divergence report — only when data present */}
      {divergence && (
        <section className="rounded-lg border border-border bg-card p-6">
          <DivergenceReportComponent divergence={divergence} />
        </section>
      )}

      {/* Entity updates — DM-only */}
      {isDM && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold border-b border-border pb-2">
            Entity Updates <span className="text-xs font-normal text-muted-foreground ml-2">DM only</span>
          </h2>
          <EntityUpdates campaignSlug={campaignSlug} sessionId={sessionId} />
        </section>
      )}

      {/* Back to plan */}
      <footer className="pt-2">
        <Link
          href={forgePlanHref}
          className="text-sm text-muted-foreground underline-offset-2 hover:underline hover:text-foreground transition-colors"
        >
          Back to Forge plan
        </Link>
      </footer>
    </main>
  );
}
