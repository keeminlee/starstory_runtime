// CampaignRoleGate — server component that enforces campaign membership/role.
// Extends the guard pattern established by active-campaign-gate.tsx.
// Returns children when the session user satisfies requiredRole,
// otherwise renders a 403-style message in-place.

import type { ReactNode } from "react";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";

type CampaignRoleGateProps = {
  /** The children to render when access is granted. */
  children: ReactNode;
  /**
   * The campaign's primary key id (UUID from campaigns.id).
   * Callers resolve campaignSlug → campaignId before passing here.
   */
  campaignId: string;
  /**
   * 'dm'     — only the DM may pass.
   * 'member' — any campaign member (DM or player) may pass.
   */
  requiredRole: "dm" | "member";
};

type MemberRow = { role: "dm" | "player" };

function lookupRole(campaignId: string, userId: string): "dm" | "player" | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT role FROM campaign_members WHERE campaign_id = ? AND user_id = ? LIMIT 1",
    )
    .get(campaignId, userId) as MemberRow | undefined;
  return row?.role ?? null;
}

export async function CampaignRoleGate({
  children,
  campaignId,
  requiredRole,
}: CampaignRoleGateProps) {
  const session = await getAuthSession();

  if (!session?.user?.id) {
    // Unauthenticated — surface a simple message; middleware handles the
    // redirect to login for full-page navigations. This handles embedded usage.
    return (
      <div role="alert" aria-live="polite" className="p-4 text-sm text-muted-foreground">
        You must be signed in to view this content.
      </div>
    );
  }

  const userId = session.user.id;
  const role = lookupRole(campaignId, userId);

  const allowed =
    requiredRole === "member"
      ? role !== null
      : role === "dm";

  if (!allowed) {
    return (
      <div role="alert" aria-live="polite" className="p-4 text-sm text-muted-foreground">
        You do not have permission to view this content.
      </div>
    );
  }

  return <>{children}</>;
}
