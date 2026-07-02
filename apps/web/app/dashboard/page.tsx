import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArchiveShell } from "@/components/layout/archive-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { STARSTORY_DISCORD_INSTALL_URL } from "@/lib/auth/primaryAuth";
import { SITE_TITLE } from "@/lib/siteMetadata";
import { getWebDashboardModel } from "@/lib/server/campaignReaders";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { listAllCampaigns } from "@/lib/server/unifiedCampaigns";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: `Campaigns | ${SITE_TITLE}`,
  alternates: {
    canonical: "/dashboard",
  },
  openGraph: {
    title: `Campaigns | ${SITE_TITLE}`,
    url: "/dashboard",
  },
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Dashboard is a redirect-only router spanning BOTH legacy meepo-bot campaigns
 * and new Starstory campaigns via the unified reader.
 * - Unsigned → redirect home.
 * - Any campaign (legacy or Starstory) → redirect to its canonical href.
 * - Edge cases (no guilds, no campaigns) → show empty state with a CTA to
 *   create a Starstory campaign directly from the browser, in addition to the
 *   Discord-install path for legacy capture.
 */
export default async function DashboardPage({ searchParams }: PageProps) {
  const query = await searchParams;

  // We still need the legacy model for its auth-state classification — it's
  // the only place that distinguishes `unsigned` / `no_authorized_guilds` /
  // `no_meepo_installed` / `no_sessions` / `ok`. The unified reader builds on
  // it under the hood, so calling both isn't duplicate work at the DB layer.
  const model = await getWebDashboardModel({ searchParams: query });

  if (model.authState === "unsigned") {
    redirect("/");
  }

  const session = await getAuthSession();
  const userId = session?.user?.id ?? null;
  const campaigns = await listAllCampaigns(userId, { searchParams: query });

  if (campaigns.length >= 1) {
    redirect(campaigns[0].href);
  }

  if (
    model.authState === "signed_in_no_authorized_guilds" ||
    model.authState === "signed_in_no_meepo_installed"
  ) {
    return (
      <ArchiveShell section="Campaigns">
        <EmptyState
          title="No campaigns yet"
          description="Create a Starstory campaign directly, or add the Discord bot to capture sessions from a server."
          actionLabel="Create Starstory campaign"
          actionHref="/campaigns/new"
          secondaryLabel="Invite Discord bot"
          secondaryHref={STARSTORY_DISCORD_INSTALL_URL}
        />
      </ArchiveShell>
    );
  }

  return (
    <ArchiveShell section="Campaigns">
      <EmptyState
        title="No campaigns yet"
        description="Create a Starstory campaign, or start a session in Discord to import one."
        actionLabel="Create Starstory campaign"
        actionHref="/campaigns/new"
        secondaryLabel="Invite Discord bot"
        secondaryHref={STARSTORY_DISCORD_INSTALL_URL}
      />
    </ArchiveShell>
  );
}
