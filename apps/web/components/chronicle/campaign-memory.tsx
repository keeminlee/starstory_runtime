"use client";

// Campaign memory search component.
// Debounced search input → FTS5 doc hits + entity-name matches.
// Clicking a result navigates to:
//   - 'recap' doc with session_id → Chronicle session view (/sessions/[id]/chronicle)
//   - 'planning' doc with session_id → Forge plan page (/sessions/[id]/plan)
//   - anything else → documents API ?path= fallback
// Integration fix landed in Chronicle sub-step 8.6 (Chronicle route now exists).

import { useState, useEffect, useRef, useCallback } from "react";

// ---------------------------------------------------------------------------
// Types (inline — lib/types/search.ts is step-10 extraction candidate)
// ---------------------------------------------------------------------------

interface SearchResult {
  file_path: string;
  title: string;
  doc_type: string;
  campaign_slug: string;
  session_id: string | null;
  snippet: string;
  rank: number;
}

interface EntityMatch {
  id: string;
  name: string;
  type: string;
  campaign_id: string;
  revealed_description: string | null;
}

interface SearchResponse {
  results: SearchResult[];
  entityMatches: EntityMatch[];
  meta: {
    query: string;
    campaignSlug: string;
    role: string;
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function groupBySession(
  results: SearchResult[],
): Map<string | null, SearchResult[]> {
  const map = new Map<string | null, SearchResult[]>();
  for (const r of results) {
    const key = r.session_id;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(r);
  }
  return map;
}

/**
 * Route a search result to the appropriate in-app page when possible,
 * falling back to the raw documents API for types without a dedicated view.
 *
 * - recap  + session_id  → /campaigns/{slug}/sessions/{id}/chronicle
 * - planning + session_id → /campaigns/{slug}/sessions/{id}/plan
 * - anything else         → /api/documents?path={filePath}
 */
function resultHref(
  result: SearchResult,
  campaignSlug: string,
): string {
  if (result.session_id) {
    if (result.doc_type === "recap") {
      return `/campaigns/${campaignSlug}/sessions/${result.session_id}/chronicle`;
    }
    if (result.doc_type === "planning") {
      return `/campaigns/${campaignSlug}/sessions/${result.session_id}/plan`;
    }
  }
  return `/api/documents?path=${encodeURIComponent(result.file_path)}`;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SnippetHtml({ html }: { html: string }) {
  return (
    <span
      className="text-sm text-gray-600"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function DocResultCard({
  result,
  campaignSlug,
}: {
  result: SearchResult;
  campaignSlug: string;
}) {
  const href = resultHref(result, campaignSlug);
  const isExternal = href.startsWith("/api/");
  return (
    <a
      href={href}
      className="block rounded border border-gray-200 p-3 hover:bg-gray-50 transition-colors"
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-sm text-gray-900">{result.title}</span>
        <span className="text-xs uppercase tracking-wide text-gray-400">
          {result.doc_type}
        </span>
      </div>
      <SnippetHtml html={result.snippet} />
    </a>
  );
}

function EntityCard({ entity }: { entity: EntityMatch }) {
  return (
    <div className="rounded border border-indigo-100 bg-indigo-50 p-3">
      <div className="flex items-center gap-2 mb-1">
        <span className="font-medium text-sm text-indigo-900">{entity.name}</span>
        <span className="text-xs uppercase tracking-wide text-indigo-400">
          {entity.type}
        </span>
      </div>
      {entity.revealed_description && (
        <p className="text-sm text-indigo-700 line-clamp-2">
          {entity.revealed_description}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface CampaignMemoryProps {
  campaignSlug: string;
}

export function CampaignMemory({ campaignSlug }: CampaignMemoryProps) {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSearch = useCallback(
    async (q: string) => {
      if (q.trim().length < 2) {
        setData(null);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/campaigns/${encodeURIComponent(campaignSlug)}/search?q=${encodeURIComponent(q)}`,
        );
        if (!res.ok) {
          const body = (await res.json()) as { error?: string };
          setError(body.error ?? `Search failed (${res.status})`);
          setData(null);
        } else {
          setData((await res.json()) as SearchResponse);
        }
      } catch {
        setError("Network error — search unavailable.");
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [campaignSlug],
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(query), 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, runSearch]);

  const grouped = data ? groupBySession(data.results) : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Search input */}
      <div className="relative">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search campaign memory…"
          className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
            searching…
          </span>
        )}
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      {/* No results */}
      {data && data.results.length === 0 && data.entityMatches.length === 0 && (
        <p className="text-sm text-gray-500">No results for "{data.meta.query}".</p>
      )}

      {/* Entity matches */}
      {data && data.entityMatches.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-indigo-500 mb-2">
            Entities
          </h3>
          <div className="flex flex-col gap-2">
            {data.entityMatches.map((e) => (
              <EntityCard key={e.id} entity={e} />
            ))}
          </div>
        </section>
      )}

      {/* Document results grouped by session */}
      {data && data.results.length > 0 && grouped && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
            Documents
          </h3>
          {Array.from(grouped.entries()).map(([sessionId, results]) => (
            <div key={sessionId ?? "__campaign"} className="mb-4">
              {sessionId && (
                <p className="text-xs text-gray-400 mb-1">
                  Session {sessionId}
                </p>
              )}
              <div className="flex flex-col gap-2">
                {results.map((r) => (
                  <DocResultCard key={r.file_path} result={r} campaignSlug={campaignSlug} />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
