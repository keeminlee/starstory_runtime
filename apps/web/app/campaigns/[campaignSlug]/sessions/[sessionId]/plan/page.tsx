// Forge planning view — Forge sub-step 5.1
// DM-only server component. Resolves session + campaign, hard-gates non-DMs,
// then renders the SessionPlanner client component.

import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { planningDocPath } from "@/lib/forge/planning-template";
import { SessionPlanner } from "@/components/forge/session-planner";
import { AiSidecar } from "@/components/forge/ai-sidecar";
import { AssetPanel } from "@/components/forge/asset-panel";
import type { Session } from "@/lib/types/campaign";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string; sessionId: string }>;
};

function getCampaignBySlug(
  slug: string,
): { id: string; name: string } | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, name FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as { id: string; name: string } | undefined) ?? null
  );
}

function getSessionRow(sessionId: string, campaignId: string): Session | null {
  const db = getDb();
  return (
    (db
      .prepare(
        `SELECT id, campaign_id, session_number, status, planning_doc_id, recap_doc_id, created_at, updated_at
         FROM sessions WHERE id = ? AND campaign_id = ? LIMIT 1`,
      )
      .get(sessionId, campaignId) as Session | undefined) ?? null
  );
}

export default async function SessionPlanPage({ params }: PageProps) {
  const { campaignSlug, sessionId } = await params;

  const authSession = await getAuthSession();
  if (!authSession?.user?.id) {
    redirect("/api/auth/signin");
  }

  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) redirect("/campaigns");

  const role = await getRole(authSession.user.id, campaign.id);

  // Hard-gate: DM only. Redirect non-DMs to the session list.
  if (role !== "dm") {
    redirect(`/campaigns/${campaignSlug}/sessions`);
  }

  const session = getSessionRow(sessionId, campaign.id);
  if (!session) redirect(`/campaigns/${campaignSlug}/sessions`);

  // Derive the planning doc path from session_number (canonical source).
  const docPath = planningDocPath(session.session_number);

  return (
    <div className="flex h-full flex-col">
      {/* Breadcrumb / header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-3">
        <p className="text-sm text-muted-foreground">
          <Link
            href={`/campaigns/${campaignSlug}/sessions`}
            className="hover:underline"
          >
            Sessions
          </Link>
          {" / "}
          <span className="text-foreground font-medium">
            Session {String(session.session_number).padStart(2, "0")} — Plan
          </span>
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            session.status === "completed"
              ? "bg-green-500/10 text-green-600 dark:text-green-400"
              : "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
          }`}
        >
          {session.status}
        </span>
      </div>

      {/* Planning editor + AI sidecar right-rail */}
      <div className="flex flex-1 flex-row overflow-hidden">
        {/* Main column: planning editor + asset panel */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex flex-1 flex-col overflow-hidden">
            <SessionPlanner
              campaignSlug={campaignSlug}
              sessionId={session.id}
              sessionNumber={session.session_number}
              docPath={docPath}
              documentId={session.planning_doc_id}
            />
          </div>
          {/* Asset panel — stacked below the planner, scrollable */}
          <div className="shrink-0 border-t border-border/60 overflow-y-auto max-h-72">
            <AssetPanel
              campaignSlug={campaignSlug}
              sessionId={session.id}
              isDM={true}
            />
          </div>
        </div>

        {/* AI sidecar — collapsible right-rail, default collapsed */}
        <AiSidecar campaignSlug={campaignSlug} sessionId={session.id} />
      </div>
    </div>
  );
}
