// Campaign dashboard — server component.
// Renders inside data-region="dashboard" of workspace-shell.tsx (sub-step 4.1).
// Three sections: session list (most-recent 5), entity count by type, recent activity (5 docs).
// Pure read-only — no mutations, no client state.

import { getDb } from "@/lib/db/index";
import type { Session, Entity, Document, SessionStatus, EntityType } from "@/lib/types/campaign";

// ── Types ────────────────────────────────────────────────────────────────────

type SessionRow = Pick<Session, "id" | "session_number" | "status" | "planning_doc_id" | "recap_doc_id">;

type EntityCountRow = {
  type: EntityType;
  count: number;
};

type RecentDocRow = Pick<Document, "id" | "title" | "doc_type" | "file_path" | "updated_at"> & {
  session_number: number | null;
};

type Props = {
  campaignId: string;
};

// ── Data fetching (synchronous — better-sqlite3) ─────────────────────────────

function fetchSessions(campaignId: string): SessionRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, session_number, status, planning_doc_id, recap_doc_id
         FROM sessions
        WHERE campaign_id = ?
        ORDER BY session_number DESC
        LIMIT 5`
    )
    .all(campaignId) as SessionRow[];
}

function fetchEntityCounts(campaignId: string): EntityCountRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT type, COUNT(*) AS count
         FROM entities
        WHERE campaign_id = ?
        GROUP BY type
        ORDER BY type ASC`
    )
    .all(campaignId) as EntityCountRow[];
}

function fetchRecentDocs(campaignId: string): RecentDocRow[] {
  const db = getDb();
  // documents has no direct campaign_id — join via sessions.
  // Also include campaign-level docs (session_id IS NULL) by left joining.
  // We filter to documents whose session belongs to this campaign,
  // OR documents with no session whose campaign membership we approximate
  // via a subquery on sessions for this campaign.
  // Simplest correct query: include docs linked to any session of this campaign.
  return db
    .prepare(
      `SELECT d.id, d.title, d.doc_type, d.file_path, d.updated_at,
              s.session_number
         FROM documents d
         LEFT JOIN sessions s ON s.id = d.session_id
        WHERE s.campaign_id = ?
        ORDER BY d.updated_at DESC
        LIMIT 5`
    )
    .all(campaignId) as RecentDocRow[];
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
      {children}
    </p>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border/50 bg-background/50 px-3 py-2.5">
      {children}
    </div>
  );
}

const STATUS_LABELS: Record<SessionStatus, string> = {
  planned: "Planned",
  completed: "Completed",
};

const STATUS_COLORS: Record<SessionStatus, string> = {
  planned: "bg-amber-400/20 text-amber-300",
  completed: "bg-emerald-400/20 text-emerald-300",
};

const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  PC: "PCs",
  NPC: "NPCs",
  location: "Locations",
  faction: "Factions",
  item: "Items",
};

function SessionBadge({ status }: { status: SessionStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${STATUS_COLORS[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

// ── Sections ──────────────────────────────────────────────────────────────────

function SessionsSection({ sessions }: { sessions: SessionRow[] }) {
  return (
    <section>
      <SectionLabel>Sessions</SectionLabel>
      {sessions.length === 0 ? (
        <Card>
          <p className="text-center text-xs text-muted-foreground">
            No sessions yet — plan one in The Forge
          </p>
        </Card>
      ) : (
        <div className="space-y-1.5">
          {sessions.map((s) => {
            const hasPlanning = Boolean(s.planning_doc_id);
            const hasRecap = Boolean(s.recap_doc_id);
            return (
              <Card key={s.id}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-foreground">
                      Session {s.session_number}
                    </span>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <SessionBadge status={s.status} />
                      {hasPlanning && (
                        <span className="text-[9px] text-muted-foreground/60">plan</span>
                      )}
                      {hasRecap && (
                        <span className="text-[9px] text-muted-foreground/60">recap</span>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}

function EntitiesSection({ counts }: { counts: EntityCountRow[] }) {
  const total = counts.reduce((sum, row) => sum + row.count, 0);

  return (
    <section>
      <SectionLabel>Entities</SectionLabel>
      <Card>
        {total === 0 ? (
          <p className="text-center text-xs text-muted-foreground">No entities yet</p>
        ) : (
          <div className="space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted-foreground">Total</span>
              <span className="text-sm font-semibold tabular-nums text-foreground">{total}</span>
            </div>
            {counts.map((row) => (
              <div key={row.type} className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">
                  {ENTITY_TYPE_LABELS[row.type]}
                </span>
                <span className="text-xs tabular-nums text-foreground/80">{row.count}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}

function RecentActivitySection({ docs }: { docs: RecentDocRow[] }) {
  return (
    <section>
      <SectionLabel>Recent Activity</SectionLabel>
      {docs.length === 0 ? (
        <Card>
          <p className="text-center text-xs text-muted-foreground">
            Import or create your first document
          </p>
        </Card>
      ) : (
        <div className="space-y-1.5">
          {docs.map((doc) => {
            // Show last path segment as a compact label
            const filename = doc.file_path.split("/").pop() ?? doc.file_path;
            return (
              <Card key={doc.id}>
                <p
                  className="truncate text-xs font-medium text-foreground"
                  title={doc.file_path}
                >
                  {filename}
                </p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-[9px] uppercase tracking-wider text-muted-foreground/70">
                    {doc.doc_type}
                  </span>
                  {doc.session_number !== null && (
                    <span className="text-[9px] text-muted-foreground/50">
                      S{doc.session_number}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ── Root export ───────────────────────────────────────────────────────────────

/**
 * CampaignDashboard — read-only server component.
 *
 * Mounts into data-region="dashboard" of WorkspaceShell.
 * Pass `campaignId` (the TEXT primary key from the campaigns table).
 *
 * Renders:
 *   - Sessions: most-recent 5, ordered by session_number DESC
 *   - Entities: total count + breakdown by type
 *   - Recent Activity: 5 most-recently-updated documents
 */
export async function CampaignDashboard({ campaignId }: Props) {
  const [sessions, entityCounts, recentDocs] = await Promise.all([
    Promise.resolve(fetchSessions(campaignId)),
    Promise.resolve(fetchEntityCounts(campaignId)),
    Promise.resolve(fetchRecentDocs(campaignId)),
  ]);

  return (
    <div className="flex flex-col gap-5 p-4">
      <SessionsSection sessions={sessions} />
      <EntitiesSection counts={entityCounts} />
      <RecentActivitySection docs={recentDocs} />
    </div>
  );
}
