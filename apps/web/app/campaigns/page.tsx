import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArchiveShell } from "@/components/layout/archive-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { SITE_TITLE } from "@/lib/siteMetadata";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { listAllCampaigns, type CampaignSource } from "@/lib/server/unifiedCampaigns";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: `Campaigns | ${SITE_TITLE}`,
  alternates: { canonical: "/campaigns" },
  openGraph: { title: `Campaigns | ${SITE_TITLE}`, url: "/campaigns" },
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CampaignsIndexPage({ searchParams }: PageProps) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/");
  }

  const query = await searchParams;
  const campaigns = await listAllCampaigns(session.user.id, {
    searchParams: query,
  });

  if (campaigns.length === 0) {
    return (
      <ArchiveShell section="Campaigns">
        <EmptyState
          title="No campaigns yet"
          description="Create a new Starstory campaign, or invite the Discord bot to surface existing ones."
          actionLabel="Create campaign"
          actionHref="/campaigns/new"
        />
      </ArchiveShell>
    );
  }

  return (
    <ArchiveShell section="Campaigns">
      <div className="mx-auto w-full max-w-3xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-serif">Campaigns</h1>
          <Link
            href="/campaigns/new"
            className="rounded-full button-primary px-4 py-2 text-xs font-bold uppercase tracking-widest"
          >
            + New
          </Link>
        </div>

        <ul className="divide-y divide-[var(--c-border,#e5e2dc)]">
          {campaigns.map((c) => (
            <li key={`${c.source}:${c.slug}:${c.guildId ?? ""}`}>
              <Link
                href={c.href}
                className="flex items-center gap-3 py-4 hover:bg-black/5"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{c.name}</span>
                    <SourceBadge source={c.source} />
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {c.sessionCount} session{c.sessionCount === 1 ? "" : "s"}
                    {c.source === "legacy" && c.guildName ? ` · ${c.guildName}` : ""}
                    {c.source === "starstory" ? ` · Starstory workspace` : ""}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </ArchiveShell>
  );
}

function SourceBadge({ source }: { source: CampaignSource }) {
  if (source === "starstory") {
    return (
      <span className="rounded bg-[#fff4e5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#a85a00]">
        Starstory
      </span>
    );
  }
  return (
    <span className="rounded bg-black/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#5c5850]">
      Legacy
    </span>
  );
}
