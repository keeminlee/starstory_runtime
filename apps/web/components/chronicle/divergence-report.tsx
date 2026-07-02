// divergence-report.tsx — Chronicle sub-step 8.5
//
// Server component. Renders the DivergenceReport envelope from sub-step 8.1.
// Three sections: planned events / actual events / divergences.
// Each divergence entry shows a kind badge (improvised | skipped | modified)
// and a confidence-adjacent note. Empty states for each section.

import type { DivergenceReport, DivergenceKind } from "@/lib/types/divergence";

interface DivergenceReportProps {
  divergence: DivergenceReport;
}

// ---------------------------------------------------------------------------
// Badge helpers
// ---------------------------------------------------------------------------

const KIND_STYLES: Record<DivergenceKind, string> = {
  improvised:
    "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  skipped:
    "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  modified:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
};

const KIND_LABELS: Record<DivergenceKind, string> = {
  improvised: "Improvised",
  skipped: "Skipped",
  modified: "Modified",
};

function KindBadge({ kind }: { kind: DivergenceKind }) {
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${KIND_STYLES[kind]}`}
    >
      {KIND_LABELS[kind]}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Summary bar
// ---------------------------------------------------------------------------

function SummaryBar({ divergence }: { divergence: DivergenceReport }) {
  const counts = {
    improvised: divergence.divergences.filter((d) => d.kind === "improvised").length,
    skipped: divergence.divergences.filter((d) => d.kind === "skipped").length,
    modified: divergence.divergences.filter((d) => d.kind === "modified").length,
  };

  if (divergence.divergences.length === 0) {
    return (
      <p className="text-sm text-muted-foreground italic">
        No divergences detected — session followed the plan closely.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {(["improvised", "skipped", "modified"] as DivergenceKind[]).map((kind) =>
        counts[kind] > 0 ? (
          <span key={kind} className="flex items-center gap-1">
            <KindBadge kind={kind} />
            <span className="text-sm font-medium">{counts[kind]}</span>
          </span>
        ) : null,
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export function DivergenceReport({ divergence }: DivergenceReportProps) {
  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Divergence Report</h2>
        <SummaryBar divergence={divergence} />
      </div>

      {/* Planned events */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Planned Events ({divergence.planned_events.length})
        </h3>
        {divergence.planned_events.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            No planned events recorded.
          </p>
        ) : (
          <ol className="space-y-1 list-decimal list-inside">
            {divergence.planned_events.map((e) => (
              <li key={e.id} className="text-sm text-foreground">
                {e.summary}
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Actual events */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Actual Events ({divergence.actual_events.length})
        </h3>
        {divergence.actual_events.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            No actual events recorded.
          </p>
        ) : (
          <ol className="space-y-1 list-decimal list-inside">
            {divergence.actual_events.map((e, i) => (
              // actual_events have no id; use index
              // eslint-disable-next-line react/no-array-index-key
              <li key={i} className="text-sm text-foreground">
                {e.summary}
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Divergence entries */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Divergences ({divergence.divergences.length})
        </h3>
        {divergence.divergences.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            No divergences to report.
          </p>
        ) : (
          <ul className="space-y-3">
            {divergence.divergences.map((entry, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <li
                key={i}
                className="rounded-lg border border-border bg-card p-4 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <KindBadge kind={entry.kind} />
                  {entry.planned_ref && (
                    <span className="text-xs text-muted-foreground">
                      planned: <span className="font-mono">{entry.planned_ref}</span>
                    </span>
                  )}
                  {entry.actual_ref && (
                    <span className="text-xs text-muted-foreground">
                      actual: <span className="font-mono">{entry.actual_ref}</span>
                    </span>
                  )}
                </div>
                <p className="text-sm text-foreground">{entry.note}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
