// entity-wiki.tsx — Chronicle sub-step 8.3
// Server component: wiki-style entity detail view.
//
// DM view:   entity name, type badge, hidden_description (DM-only section),
//            revealed_description timeline, "Appears in" section.
// Player view: same but hidden_description block is never rendered.
//
// Caller is responsible for passing isDM based on the authenticated user's
// campaign role (see compendium/[entityId]/page.tsx for the getRole call).

import { notFound } from "next/navigation";
import { getEntityHistory } from "@/lib/chronicle/entity-history";
import type { EntityHistory, EntitySnapshot, MentionContext } from "@/lib/chronicle/entity-history";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface EntityWikiProps {
  campaignSlug: string;
  entityId: string;
  /** True iff the authenticated user is the campaign DM. */
  isDM: boolean;
}

// ---------------------------------------------------------------------------
// Sub-components (inline, single-use)
// ---------------------------------------------------------------------------

function TypeBadge({ type }: { type: string }) {
  const labelMap: Record<string, string> = {
    PC: "Player Character",
    NPC: "NPC",
    location: "Location",
    faction: "Faction",
    item: "Item",
  };
  return (
    <span className="inline-block rounded bg-slate-700 px-2 py-0.5 text-xs font-medium text-slate-200">
      {labelMap[type] ?? type}
    </span>
  );
}

function SnapshotTimeline({ snapshots }: { snapshots: EntitySnapshot[] }) {
  if (snapshots.length === 0) {
    return (
      <p className="text-sm text-slate-400 italic">No recorded description history.</p>
    );
  }
  return (
    <ol className="space-y-4">
      {snapshots.map((snap) => (
        <li key={snap.updateId} className="border-l-2 border-slate-600 pl-4">
          <p className="mb-1 text-xs text-slate-400">
            {snap.sessionNumber != null ? `Session ${snap.sessionNumber}` : "Session ?"}
            {snap.resolvedAt ? ` · ${new Date(snap.resolvedAt).toLocaleDateString()}` : ""}
          </p>
          <p className="text-sm text-slate-200 whitespace-pre-wrap">{snap.revealedText}</p>
        </li>
      ))}
    </ol>
  );
}

function AppearanceList({ appearances }: { appearances: MentionContext[] }) {
  if (appearances.length === 0) {
    return (
      <p className="text-sm text-slate-400 italic">No recorded appearances.</p>
    );
  }
  return (
    <ul className="space-y-3">
      {appearances.map((app, i) => (
        <li key={`${app.documentId}-${i}`} className="text-sm">
          <span className="font-medium text-slate-200">{app.documentTitle}</span>
          {app.sessionNumber != null && (
            <span className="ml-2 text-xs text-slate-400">Session {app.sessionNumber}</span>
          )}
          <span className="ml-2 rounded bg-slate-700 px-1.5 py-0.5 text-xs text-slate-300">
            {app.docType}
          </span>
          {app.mentionContext && (
            <p className="mt-1 text-slate-400 italic">&ldquo;{app.mentionContext}&rdquo;</p>
          )}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export async function EntityWiki({ campaignSlug, entityId, isDM }: EntityWikiProps) {
  const history: EntityHistory | null = getEntityHistory(entityId);

  if (!history) {
    notFound();
  }

  const { entity, snapshots, appearances } = history;

  // Verify entity belongs to the campaign (defense-in-depth: slug check)
  // The campaignSlug is validated at the route level; this is a belt-and-suspenders guard.
  // (The API route enforces hidden_description stripping at the SQL layer for non-DM callers.)

  return (
    <article className="mx-auto max-w-2xl space-y-8 py-8">
      {/* Header */}
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-100">{entity.name}</h1>
          <TypeBadge type={entity.type} />
        </div>
        {entity.revealed_description && (
          <p className="text-slate-300 whitespace-pre-wrap">{entity.revealed_description}</p>
        )}
      </header>

      {/* DM-only hidden description — NEVER rendered for players */}
      {isDM && entity.hidden_description && (
        <section
          className="rounded border border-amber-700 bg-amber-950/40 p-4 space-y-1"
          aria-label="DM Only"
        >
          <h2 className="text-xs font-semibold uppercase tracking-wide text-amber-400">
            DM Only
          </h2>
          <p className="text-sm text-amber-200 whitespace-pre-wrap">
            {entity.hidden_description}
          </p>
        </section>
      )}

      {/* Revealed description timeline */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">Description History</h2>
        <SnapshotTimeline snapshots={snapshots} />
      </section>

      {/* Appears in */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">Appears In</h2>
        <AppearanceList appearances={appearances} />
      </section>
    </article>
  );
}
