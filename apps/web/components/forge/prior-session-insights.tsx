"use client";

// prior-session-insights.tsx — Chronicle sub-step 8.5
//
// Client component. Receives resolved PriorSessionInsights data as a prop and
// renders a collapsible panel titled "Insights from session N-1".
// Mounted by SessionPlanner when prior session data is available.
// No-op (returns null) when data is null.

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { PriorSessionInsights } from "@/lib/chronicle/prior-session";

interface PriorSessionInsightsPanelProps {
  insights: PriorSessionInsights | null;
}

export function PriorSessionInsightsPanel({
  insights,
}: PriorSessionInsightsPanelProps) {
  const [open, setOpen] = useState(false);

  if (!insights) return null;

  const { priorSessionNumber, chronicleHref, divergenceSummary, acceptedEntityUpdates } =
    insights;

  const totalDivergences =
    divergenceSummary.improvised + divergenceSummary.skipped + divergenceSummary.modified;

  return (
    <div className="mb-3 rounded-lg border border-border/60 bg-muted/40">
      {/* Collapsible header */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/60 transition-colors rounded-lg"
      >
        <span className="text-sm font-semibold">
          Insights from session {priorSessionNumber}
        </span>
        <span className="text-muted-foreground">
          {open ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </span>
      </button>

      {open && (
        <div className="border-t border-border/40 px-4 pb-4 pt-3 space-y-4">
          {/* Divergence summary */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Divergences ({totalDivergences})
            </p>
            {totalDivergences === 0 ? (
              <p className="text-sm text-muted-foreground italic">
                Session followed the plan closely.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {divergenceSummary.improvised > 0 && (
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                    {divergenceSummary.improvised} improvised
                  </span>
                )}
                {divergenceSummary.skipped > 0 && (
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
                    {divergenceSummary.skipped} skipped
                  </span>
                )}
                {divergenceSummary.modified > 0 && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    {divergenceSummary.modified} modified
                  </span>
                )}
              </div>
            )}

            {/* Top divergence items (first 3) */}
            {divergenceSummary.items.slice(0, 3).map((item, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <p key={i} className="text-xs text-muted-foreground line-clamp-1">
                <span className="capitalize font-medium">{item.kind}:</span>{" "}
                {item.note}
              </p>
            ))}
            {divergenceSummary.items.length > 3 && (
              <p className="text-xs text-muted-foreground">
                +{divergenceSummary.items.length - 3} more divergences in the Chronicle
              </p>
            )}
          </div>

          {/* Accepted entity updates */}
          {acceptedEntityUpdates.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                New / Updated Entities ({acceptedEntityUpdates.length})
              </p>
              <ul className="space-y-0.5">
                {acceptedEntityUpdates.slice(0, 5).map((u) => (
                  <li key={u.id} className="text-xs text-foreground">
                    {u.update_kind === "new_entity" ? (
                      <span>
                        <span className="font-medium">{u.suggested_name ?? "?"}</span>
                        {u.suggested_type && (
                          <span className="ml-1 text-muted-foreground">
                            ({u.suggested_type})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-muted-foreground italic">
                        Description update on entity {u.entity_id ?? "?"}
                      </span>
                    )}
                  </li>
                ))}
                {acceptedEntityUpdates.length > 5 && (
                  <li className="text-xs text-muted-foreground">
                    +{acceptedEntityUpdates.length - 5} more in the Chronicle
                  </li>
                )}
              </ul>
            </div>
          )}

          {/* Chronicle link */}
          <Link
            href={chronicleHref}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
          >
            View full Chronicle for session {priorSessionNumber}
          </Link>
        </div>
      )}
    </div>
  );
}
