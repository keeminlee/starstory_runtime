"use client";

// recap-viewer.tsx — Chronicle sub-step 8.5
//
// Renders a Starstory planning-aware recap markdown string with @{entity-name}
// tokens linkified via linkifyMentions from entity-links.ts.
//
// Role-aware: when isDM=false, the caller provides an entityMap built for player
// mode (i.e. entities with no revealed_description are suppressed — map to null
// or omitted). This is defense-in-depth layer 3; the API and SQL also enforce it.
//
// react-markdown + remark-gfm handle standard markdown rendering.
// The component is client-side to allow future interactivity (e.g. mention hover).

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { linkifyMentions } from "@/lib/chronicle/entity-links";
import type { EntityMap } from "@/lib/chronicle/entity-links";

interface RecapViewerProps {
  campaignSlug: string;
  sessionId: string;
  recapMarkdown: string;
  /** Pre-fetched entity map: lowercased name → entityId. Player-mode callers omit
   *  unrevealed entities. DM-mode callers include all. Defaults to empty map. */
  entityLinkMap?: EntityMap;
  /** When false, player-mode entity map should already exclude unrevealed entities.
   *  This prop is informational — the map itself enforces the invariant. */
  isDM?: boolean;
}

export function RecapViewer({
  campaignSlug,
  recapMarkdown,
  entityLinkMap,
  isDM = false,
}: RecapViewerProps) {
  // Resolve mentions using the pre-fetched entity map (pure, no DB).
  const map = entityLinkMap ?? new Map<string, string>();
  const linkedMarkdown = linkifyMentions(recapMarkdown, campaignSlug, map);

  if (!recapMarkdown.trim()) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        No recap content available.
      </div>
    );
  }

  return (
    <article className="prose prose-slate dark:prose-invert max-w-none">
      {isDM && (
        <p className="not-prose mb-4 inline-flex items-center gap-1.5 rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
          DM view — all entity links visible
        </p>
      )}
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{linkedMarkdown}</ReactMarkdown>
    </article>
  );
}
