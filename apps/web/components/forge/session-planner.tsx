"use client";

// SessionPlanner — Forge sub-step 5.1
// Client component that fetches the planning doc content via the documents API,
// renders a raw-markdown textarea (reusing the DocumentEditor pattern from step 4),
// and saves via PUT to the same documents API.
// On first open (empty/missing doc), injects the planning template.
// Sub-step 5.2: wraps textarea with EntityTagger for inline @mention support.
// After save, parses @{entity-name} mentions and POSTs entity_mentions rows.
// Sub-step 8.5: mounts PriorSessionInsightsPanel above the editor when session N-1
// has a completed Chronicle (pure DB read via /api/.../prior-session route).

import { useState, useEffect } from "react";
import { Save, Loader2 } from "lucide-react";
import { buildPlanningTemplate } from "@/lib/forge/planning-template";
import { parseMentions } from "@/lib/forge/extract-mentions";
import { EntityTagger } from "@/components/forge/entity-tagger";
import { PriorSessionInsightsPanel } from "@/components/forge/prior-session-insights";
import type { PriorSessionInsights } from "@/lib/chronicle/prior-session";

type SessionPlannerProps = {
  campaignSlug: string;
  sessionId: string;
  sessionNumber: number;
  /** Relative file path, e.g. "planning/session_03.md" */
  docPath: string;
  /** Document id for entity mention linking (null until doc is persisted). */
  documentId?: string | null;
};

export function SessionPlanner({
  campaignSlug,
  sessionId,
  sessionNumber,
  docPath,
  documentId = null,
}: SessionPlannerProps) {
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [priorInsights, setPriorInsights] = useState<PriorSessionInsights | null>(null);

  // Load planning doc content on mount.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setDirty(false);

    fetch(
      `/api/campaigns/${campaignSlug}/documents?path=${encodeURIComponent(docPath)}`,
    )
      .then(async (res) => {
        if (res.status === 404) return "";
        if (!res.ok) throw new Error(`Failed to load planning doc (${res.status})`);
        return res.text();
      })
      .then((text) => {
        if (cancelled) return;
        // Inject template if doc is empty or missing.
        const content =
          text.trim().length === 0
            ? buildPlanningTemplate(sessionNumber, `Session ${sessionNumber}`)
            : text;
        setDraft(content);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load planning doc",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [campaignSlug, docPath, sessionNumber]);

  // Fetch prior session insights (Chronicle sub-step 8.5).
  // Non-blocking: failures silently suppress the panel.
  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/campaigns/${campaignSlug}/sessions/${sessionId}/prior-session`,
    )
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { insights: PriorSessionInsights | null };
        if (!cancelled) {
          setPriorInsights(data.insights ?? null);
        }
      })
      .catch(() => {
        // Non-fatal — panel simply won't render
      });
    return () => {
      cancelled = true;
    };
  }, [campaignSlug, sessionId]);

  async function handleSave() {
    if (saving) return;
    setSaving(true);
    setSaveError(null);

    try {
      const res = await fetch(`/api/campaigns/${campaignSlug}/documents`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: docPath, content: draft }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? `Save failed (${res.status})`);
      }

      setDirty(false);

      // After save: parse @{entity-name} mentions and POST entity_mentions rows
      // for each distinct entity name found in the doc.  We match by name against
      // the campaign entity list; unrecognised names are silently skipped (entity
      // may not exist yet — user can tag it explicitly via the picker).
      if (documentId) {
        const mentionedNames = parseMentions(draft);
        if (mentionedNames.length > 0) {
          // Fetch entity list to resolve names → ids.
          const entRes = await fetch(
            `/api/campaigns/${campaignSlug}/entities`,
          );
          if (entRes.ok) {
            const { entities } = (await entRes.json()) as {
              entities: Array<{ id: string; name: string }>;
            };
            const nameToId = new Map(
              entities.map((e) => [e.name.toLowerCase(), e.id]),
            );
            await Promise.allSettled(
              mentionedNames.map((name) => {
                const entityId = nameToId.get(name);
                if (!entityId) return Promise.resolve();
                return fetch(
                  `/api/campaigns/${campaignSlug}/entities/${entityId}/mentions`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      document_id: documentId,
                      session_id: sessionId,
                      mention_kind: "planning",
                    }),
                  },
                );
              }),
            );
          }
        }
      }
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save planning doc",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        Loading planning doc…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Prior session insights panel (Chronicle sub-step 8.5) */}
      <PriorSessionInsightsPanel insights={priorInsights} />

      {/* Toolbar */}
      <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-2">
        <span className="truncate text-xs text-muted-foreground">{docPath}</span>
        <div className="flex items-center gap-2">
          {saveError && (
            <span className="text-xs text-destructive">{saveError}</span>
          )}
          {dirty && !saving && (
            <span className="text-xs text-muted-foreground">Unsaved changes</span>
          )}
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || !dirty}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50 hover:bg-primary/90 transition-colors"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save
          </button>
        </div>
      </div>

      {/* Editor — EntityTagger wraps the textarea for inline @mention support */}
      <EntityTagger
        campaignSlug={campaignSlug}
        documentId={documentId}
        sessionId={sessionId}
        value={draft}
        onChange={(v) => {
          setDraft(v);
          setDirty(true);
        }}
        placeholder="Session planning doc… (type @ to mention an entity)"
      />
    </div>
  );
}
