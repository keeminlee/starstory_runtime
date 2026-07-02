"use client";

import { useState } from "react";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { FileTree } from "@/components/workspace/file-tree";
import { DocumentViewer } from "@/components/workspace/document-viewer";
import { DocumentEditor } from "@/components/workspace/document-editor";
import { CampaignDashboard } from "@/components/workspace/campaign-dashboard";

// ── Types ──────────────────────────────────────────────────────────────────

type Mode = "view" | "edit";

type WorkspaceClientProps = {
  campaignSlug: string;
  campaignId: string;
  isDM: boolean;
};

// ── WorkspaceClient ────────────────────────────────────────────────────────

/**
 * Client wrapper for the campaign workspace.
 *
 * Owns the two pieces of client-side state:
 *   - selectedPath: which document is currently open (null = nothing selected)
 *   - mode: "view" (DocumentViewer) or "edit" (DocumentEditor, DM-only)
 *
 * Renders WorkspaceShell with real content in all three regions.
 * CampaignDashboard is a server component but is safe to import here because
 * Next.js allows RSCs to be rendered as children of client components.
 */
export function WorkspaceClient({
  campaignSlug,
  campaignId,
  isDM,
}: WorkspaceClientProps) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("view");

  // When a file is selected from the tree, switch to view mode by default.
  function handleSelect(path: string) {
    setSelectedPath(path);
    setMode("view");
  }

  // After a successful save in edit mode, stay in edit mode (draft is updated).
  function handleSaved() {
    // No-op at this layer — DocumentEditor handles internal state refresh.
  }

  // Mode toggle button — only shown when a document is selected and user is DM.
  function renderModeToggle() {
    if (!selectedPath || !isDM) return null;
    return (
      <div className="flex shrink-0 items-center justify-end border-b border-border/60 px-4 py-1.5">
        <button
          type="button"
          onClick={() => setMode((m) => (m === "view" ? "edit" : "view"))}
          className="rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-accent/40 hover:text-foreground transition-colors"
        >
          {mode === "view" ? "Edit" : "View"}
        </button>
      </div>
    );
  }

  const mainContent = (
    <div className="flex flex-1 flex-col overflow-hidden">
      {renderModeToggle()}
      {mode === "edit" && isDM ? (
        <DocumentEditor
          campaignSlug={campaignSlug}
          filePath={selectedPath}
          onSaved={handleSaved}
        />
      ) : (
        <DocumentViewer campaignSlug={campaignSlug} filePath={selectedPath} />
      )}
    </div>
  );

  return (
    <WorkspaceShell
      fileTree={
        <FileTree
          campaignSlug={campaignSlug}
          onSelect={handleSelect}
          selectedPath={selectedPath}
        />
      }
      main={mainContent}
      dashboard={<CampaignDashboard campaignId={campaignId} />}
    />
  );
}
