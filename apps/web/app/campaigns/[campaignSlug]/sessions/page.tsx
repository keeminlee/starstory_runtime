// Session list — Forge sub-step 5.1
// Server component: fetches sessions from the Starstory DB, checks auth.
// DM sees "+ New Session" button; players see list only.
// Replaces the legacy redirect that was here before.

import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import type { Session } from "@/lib/types/campaign";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string }>;
};

function getCampaignBySlug(slug: string): { id: string; name: string } | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, name FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as { id: string; name: string } | undefined) ?? null
  );
}

function getSessionsForCampaign(campaignId: string): Session[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, campaign_id, session_number, status, planning_doc_id, recap_doc_id, created_at, updated_at
       FROM sessions WHERE campaign_id = ? ORDER BY session_number DESC`,
    )
    .all(campaignId) as Session[];
}

export default async function SessionsPage({ params }: PageProps) {
  const { campaignSlug } = await params;

  const authSession = await getAuthSession();
  if (!authSession?.user?.id) {
    redirect("/api/auth/signin");
  }

  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) {
    redirect(`/campaigns`);
  }

  const role = await getRole(authSession.user.id, campaign.id);
  if (!role) {
    redirect(`/campaigns`);
  }

  const sessions = getSessionsForCampaign(campaign.id);
  const userIsDM = role === "dm";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            <Link
              href={`/campaigns/${campaignSlug}/workspace`}
              className="hover:underline"
            >
              {campaign.name}
            </Link>
            {" / Sessions"}
          </p>
          <h1 className="mt-1 text-xl font-semibold">Sessions</h1>
        </div>
        {userIsDM && (
          <Link
            href={`/campaigns/${campaignSlug}/sessions/new`}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <span aria-hidden="true">+</span>
            New Session
          </Link>
        )}
      </div>

      {/* Session list */}
      {sessions.length === 0 ? (
        <div className="rounded-lg border border-border/60 bg-background/60 px-6 py-12 text-center text-sm text-muted-foreground">
          {userIsDM
            ? "No sessions yet. Create the first one above."
            : "No sessions have been created yet."}
        </div>
      ) : (
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id}>
              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/60 px-4 py-3 hover:bg-accent/20 transition-colors">
                <div className="flex items-center gap-3">
                  {/* Session number badge */}
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {String(s.session_number).padStart(2, "0")}
                  </span>
                  <span className="text-sm font-medium">
                    Session {s.session_number}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      s.status === "completed"
                        ? "bg-green-500/10 text-green-600 dark:text-green-400"
                        : "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
                {userIsDM && s.planning_doc_id && (
                  <Link
                    href={`/campaigns/${campaignSlug}/sessions/${s.id}/plan`}
                    className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors"
                  >
                    Plan →
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
