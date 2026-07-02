// compendium/[entityId]/page.tsx — Chronicle sub-step 8.3
//
// Entity detail route. Renders <EntityWiki> passing isDM based on the
// authenticated user's campaign role.
//
// Security contract (defense-in-depth layer 3):
//   isDM prop gates hidden_description rendering in EntityWiki.
//   The API route (layer 2) and SQL SELECT (layer 1) also enforce this invariant.
//   All three layers must agree: a player path must never receive or render hidden_description.

import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db/index";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getRole } from "@/lib/auth/campaign-roles";
import { EntityWiki } from "@/components/chronicle/entity-wiki";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string; entityId: string }>;
};

type CampaignRow = { id: string };

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

export default async function EntityDetailPage({ params }: PageProps) {
  const { campaignSlug, entityId } = await params;

  const authSession = await getAuthSession();
  if (!authSession?.user?.id) {
    redirect(
      `/api/auth/signin/discord?callbackUrl=/campaigns/${campaignSlug}/compendium/${entityId}`,
    );
  }

  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) notFound();

  const role = await getRole(authSession.user.id, campaign!.id);
  if (!role) notFound(); // not a member

  const isDM = role === "dm";

  return (
    <main className="px-4">
      <EntityWiki campaignSlug={campaignSlug} entityId={entityId} isDM={isDM} />
    </main>
  );
}
