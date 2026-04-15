// New session creation — Forge sub-step 5.1
// DM-only server component. Auth + role-check happen here; the form itself
// is a client component (NewSessionForm) that POSTs JSON to the sessions API
// and redirects to the new planning pane.

import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { NewSessionForm } from "@/components/forge/new-session-form";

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

function getNextSessionNumber(campaignId: string): number {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT COALESCE(MAX(session_number), 0) AS max_num FROM sessions WHERE campaign_id = ?",
    )
    .get(campaignId) as { max_num: number };
  return row.max_num + 1;
}

export default async function NewSessionPage({ params }: PageProps) {
  const { campaignSlug } = await params;

  const authSession = await getAuthSession();
  if (!authSession?.user?.id) redirect("/api/auth/signin");

  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) redirect("/campaigns");

  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") redirect(`/campaigns/${campaignSlug}/sessions`);

  const nextNumber = getNextSessionNumber(campaign.id);

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <NewSessionForm
        campaignSlug={campaignSlug}
        defaultSessionNumber={nextNumber}
      />
    </div>
  );
}
