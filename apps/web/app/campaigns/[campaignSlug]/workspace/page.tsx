import { notFound } from "next/navigation";
import { getDb } from "@/lib/db/index";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getRole } from "@/lib/auth/campaign-roles";
import { WorkspaceClient } from "@/components/workspace/workspace-client";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Workspace route — resolves campaign slug to a DB id, checks membership,
 * then renders WorkspaceClient which owns selectedPath + mode client state
 * and mounts FileTree / DocumentViewer|Editor / CampaignDashboard into
 * the WorkspaceShell regions.
 */
export default async function WorkspacePage({ params }: PageProps) {
  const { campaignSlug } = await params;

  // Resolve slug → campaign row (id required by CampaignDashboard + getRole).
  const db = getDb();
  const campaign = db
    .prepare("SELECT id FROM campaigns WHERE slug = ? LIMIT 1")
    .get(campaignSlug) as { id: string } | undefined;

  if (!campaign) notFound();

  // Auth — unauthenticated users get a 404-equivalent (workspace is member-only).
  const session = await getAuthSession();
  if (!session?.user?.id) notFound();

  const role = await getRole(session.user.id, campaign.id);
  if (!role) notFound();

  const isDM = role === "dm";

  return (
    <WorkspaceClient
      campaignSlug={campaignSlug}
      campaignId={campaign.id}
      isDM={isDM}
    />
  );
}
