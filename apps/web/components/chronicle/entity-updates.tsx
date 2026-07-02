"use client";

// entity-updates.tsx — Chronicle sub-step 8.2
// DM-only component. Lists pending entity_updates for a session, grouped by kind.
// Each card has Accept / Reject buttons. hidden_description is shown only here (DM surface).
// After accept/reject, the list refetches automatically.

import { useCallback, useEffect, useState } from "react";
import type { EntityUpdate, EntityUpdateKind } from "@/lib/types/entity-update";

interface EntityUpdatesProps {
  campaignSlug: string;
  sessionId: string;
}

interface ApiResponse {
  entity_updates: EntityUpdate[];
}

async function fetchUpdates(
  campaignSlug: string,
  sessionId: string,
): Promise<EntityUpdate[]> {
  const res = await fetch(
    `/api/campaigns/${campaignSlug}/entity-updates?sessionId=${sessionId}&status=pending`,
  );
  if (!res.ok) return [];
  const data = (await res.json()) as ApiResponse;
  return data.entity_updates ?? [];
}

async function resolveUpdate(
  campaignSlug: string,
  updateId: string,
  action: "accept" | "reject",
): Promise<boolean> {
  const res = await fetch(
    `/api/campaigns/${campaignSlug}/entity-updates/${updateId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    },
  );
  return res.ok;
}

function kindLabel(kind: EntityUpdateKind): string {
  return kind === "new_entity" ? "New Entity" : "Description Update";
}

function NewEntityCard({
  update,
  onAction,
}: {
  update: EntityUpdate;
  onAction: (id: string, action: "accept" | "reject") => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          New Entity
        </span>
        <span className="rounded bg-muted px-1.5 py-0.5 text-xs">
          {update.suggested_type ?? "unknown"}
        </span>
      </div>
      <p className="font-semibold">{update.suggested_name ?? "(unnamed)"}</p>
      {update.suggested_revealed_description && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-0.5">
            Revealed description
          </p>
          <p className="text-sm">{update.suggested_revealed_description}</p>
        </div>
      )}
      {update.suggested_hidden_description && (
        <div className="rounded border border-amber-300 bg-amber-50 dark:bg-amber-950 dark:border-amber-700 p-2">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mb-0.5">
            DM-only notes
          </p>
          <p className="text-sm text-amber-900 dark:text-amber-100">
            {update.suggested_hidden_description}
          </p>
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <button
          onClick={() => onAction(update.id, "accept")}
          className="rounded bg-green-600 px-3 py-1 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          Accept
        </button>
        <button
          onClick={() => onAction(update.id, "reject")}
          className="rounded bg-destructive px-3 py-1 text-sm font-medium text-destructive-foreground hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-destructive"
        >
          Reject
        </button>
      </div>
    </div>
  );
}

function DescriptionUpdateCard({
  update,
  onAction,
}: {
  update: EntityUpdate;
  onAction: (id: string, action: "accept" | "reject") => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Description Update
        </span>
        <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
          entity: {update.entity_id ?? "?"}
        </span>
      </div>
      {update.suggested_revealed_description && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-0.5">
            New paragraph to append
          </p>
          <p className="text-sm">{update.suggested_revealed_description}</p>
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <button
          onClick={() => onAction(update.id, "accept")}
          className="rounded bg-green-600 px-3 py-1 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          Accept
        </button>
        <button
          onClick={() => onAction(update.id, "reject")}
          className="rounded bg-destructive px-3 py-1 text-sm font-medium text-destructive-foreground hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-destructive"
        >
          Reject
        </button>
      </div>
    </div>
  );
}

export function EntityUpdates({ campaignSlug, sessionId }: EntityUpdatesProps) {
  const [updates, setUpdates] = useState<EntityUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionPending, setActionPending] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchUpdates(campaignSlug, sessionId);
    setUpdates(data);
    setLoading(false);
  }, [campaignSlug, sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = useCallback(
    async (id: string, action: "accept" | "reject") => {
      setActionPending(id);
      const ok = await resolveUpdate(campaignSlug, id, action);
      if (ok) {
        // Refetch to show updated list (optimistic removal possible but re-fetch is simpler).
        await load();
      }
      setActionPending(null);
    },
    [campaignSlug, load],
  );

  if (loading) {
    return (
      <div className="py-4 text-sm text-muted-foreground">
        Loading entity updates...
      </div>
    );
  }

  if (updates.length === 0) {
    return (
      <div className="py-4 text-sm text-muted-foreground">
        No pending entity updates for this session.
      </div>
    );
  }

  const newEntities = updates.filter((u) => u.update_kind === "new_entity");
  const descUpdates = updates.filter(
    (u) => u.update_kind === "description_update",
  );

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">
        Pending Entity Updates ({updates.length})
      </h2>

      {actionPending && (
        <p className="text-sm text-muted-foreground">Processing...</p>
      )}

      {newEntities.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            New Entities ({newEntities.length})
          </h3>
          {newEntities.map((u) => (
            <NewEntityCard
              key={u.id}
              update={u}
              onAction={handleAction}
            />
          ))}
        </section>
      )}

      {descUpdates.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Description Updates ({descUpdates.length})
          </h3>
          {descUpdates.map((u) => (
            <DescriptionUpdateCard
              key={u.id}
              update={u}
              onAction={handleAction}
            />
          ))}
        </section>
      )}
    </div>
  );
}
