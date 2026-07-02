import type { ReactNode } from "react";
import { ArchiveShell } from "@/components/layout/archive-shell";

export const dynamic = "force-dynamic";

type WorkspaceLayoutProps = {
  children: ReactNode;
  params: Promise<{ campaignSlug: string }>;
};

/**
 * Workspace layout — wraps the workspace route in the existing ArchiveShell chrome
 * (floating rail + top controls) and provides a full-height content area for the
 * WorkspaceShell three-region frame to fill.
 */
export default async function WorkspaceLayout({ children, params }: WorkspaceLayoutProps) {
  const { campaignSlug } = await params;

  return (
    <ArchiveShell
      section="Workspace"
      campaignName={campaignSlug}
      showCampaignSelector={false}
      contentClassName="archive-shell-transition-target flex h-[calc(100vh-4rem)] w-full overflow-hidden p-0 pt-16"
    >
      {children}
    </ArchiveShell>
  );
}
