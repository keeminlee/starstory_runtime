"use client";

import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// ── Types ──────────────────────────────────────────────────────────────────

type DocumentViewerProps = {
  /** Campaign slug — needed to build the API URL. */
  campaignSlug: string;
  /** Relative file path within the campaign (e.g. "planning/session_03.md"). */
  filePath: string | null;
};

// ── DocumentViewer ────────────────────────────────────────────────────────

/**
 * Renders a campaign markdown document fetched from the documents API.
 * Read-only. Entity linking is deferred to Chronicle step 8.
 */
export function DocumentViewer({ campaignSlug, filePath }: DocumentViewerProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!filePath) {
      setContent(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setContent(null);

    fetch(
      `/api/campaigns/${campaignSlug}/documents?path=${encodeURIComponent(filePath)}`,
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load document (${res.status})`);
        return res.text();
      })
      .then((text) => {
        if (cancelled) return;
        setContent(text);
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

  if (!filePath) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        Select a document from the file tree to view it here.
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
    <article className="prose prose-sm dark:prose-invert mx-auto max-w-3xl px-6 py-8">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {content ?? ""}
      </ReactMarkdown>
    </article>
  );
}
