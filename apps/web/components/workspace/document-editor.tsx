"use client";

import { useState, useEffect } from "react";
import { Save, Loader2 } from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────

type DocumentEditorProps = {
  /** Campaign slug — needed to build the API URL. */
  campaignSlug: string;
  /** Relative file path within the campaign (e.g. "planning/session_03.md"). */
  filePath: string | null;
  /** Called after a successful save so the viewer can refresh its content. */
  onSaved?: () => void;
};

// ── DocumentEditor ────────────────────────────────────────────────────────

/**
 * Raw-markdown editor (BYO-first). Loads content from the documents API,
 * lets the DM edit in a <textarea>, and saves via PUT.
 * No rich editor — plain markdown editing only.
 */
export function DocumentEditor({
  campaignSlug,
  filePath,
  onSaved,
}: DocumentEditorProps) {
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  // Load content whenever filePath changes
  useEffect(() => {
    if (!filePath) {
      setDraft("");
      setError(null);
      setDirty(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setDirty(false);

    fetch(
      `/api/campaigns/${campaignSlug}/documents?path=${encodeURIComponent(filePath)}`,
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load document (${res.status})`);
        return res.text();
      })
      .then((text) => {
        if (cancelled) return;
        setDraft(text);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load document");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [campaignSlug, filePath]);

  async function handleSave() {
    if (!filePath || saving) return;
    setSaving(true);
    setSaveError(null);

    try {
      const res = await fetch(`/api/campaigns/${campaignSlug}/documents`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: filePath, content: draft }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? `Save failed (${res.status})`);
      }

      setDirty(false);
      onSaved?.();
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save document",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!filePath) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        Select a document from the file tree to edit it here.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        Loading…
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
    <div className="flex flex-1 flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2">
        <span className="truncate text-xs text-muted-foreground">{filePath}</span>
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

      {/* Editor */}
      <textarea
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setDirty(true);
        }}
        spellCheck={false}
        className="flex-1 resize-none bg-background p-4 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground"
        placeholder="Start writing markdown…"
      />
    </div>
  );
}
