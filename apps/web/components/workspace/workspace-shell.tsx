"use client";

import type { ReactNode } from "react";

type WorkspaceShellProps = {
  /** Left sidebar region — file tree mounts here (sub-step 2). */
  fileTree?: ReactNode;
  /** Center region — document viewer/editor mounts here (sub-step 2). */
  main?: ReactNode;
  /** Right panel region — campaign dashboard mounts here (sub-step 3). */
  dashboard?: ReactNode;
};

/**
 * WorkspaceShell — three-region layout frame for the campaign workspace.
 *
 * Regions:
 *   data-region="tree"      — left sidebar, ~260px, file tree navigator
 *   data-region="main"      — center flex-1, document viewer/editor
 *   data-region="dashboard" — right panel, ~320px, campaign dashboard
 *
 * Sub-steps 2 and 3 pass content via the slot props above.
 * Until then each region renders a labeled placeholder.
 */
export function WorkspaceShell({ fileTree, main, dashboard }: WorkspaceShellProps) {
  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* ── Left sidebar: file tree ── */}
      <aside
        data-region="tree"
        className="flex w-64 shrink-0 flex-col overflow-y-auto border-r border-border/60 bg-background/60"
      >
        {fileTree ?? (
          <div className="flex flex-1 items-center justify-center p-4 text-center text-sm text-muted-foreground">
            File tree — populated in sub-step 2
          </div>
        )}
      </aside>

      {/* ── Center: document viewer / editor ── */}
      <section
        data-region="main"
        className="flex flex-1 flex-col overflow-y-auto bg-background"
      >
        {main ?? (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
            Document viewer / editor — populated in sub-step 2
          </div>
        )}
      </section>

      {/* ── Right panel: campaign dashboard ── */}
      <aside
        data-region="dashboard"
        className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-border/60 bg-background/60"
      >
        {dashboard ?? (
          <div className="flex flex-1 items-center justify-center p-4 text-center text-sm text-muted-foreground">
            Campaign dashboard — populated in sub-step 3
          </div>
        )}
      </aside>
    </div>
  );
}
