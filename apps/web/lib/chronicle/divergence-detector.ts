// divergence-detector.ts — pure post-processing module.
// Primary flow: divergence extraction happens inside recap-generator (single LLM call).
// This module: standalone parse/validate utility for callers that have a raw JSON string
// (e.g. re-rendering divergence from the stored doc without re-running the model).

import type { DivergenceReport, DivergenceEntry, DivergenceKind } from "@/lib/types/divergence";
import { EMPTY_DIVERGENCE_REPORT } from "@/lib/types/divergence";

export type { DivergenceReport, DivergenceEntry, DivergenceKind };

const VALID_KINDS = new Set<DivergenceKind>(["improvised", "skipped", "modified"]);

function isValidKind(v: unknown): v is DivergenceKind {
  return typeof v === "string" && VALID_KINDS.has(v as DivergenceKind);
}

/**
 * Parse and validate a raw JSON string into a DivergenceReport.
 * Returns EMPTY_DIVERGENCE_REPORT if parsing or validation fails.
 */
export function parseDivergenceEnvelope(raw: string): DivergenceReport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.warn("[divergence-detector] Failed to parse divergence JSON:", raw.slice(0, 200));
    return EMPTY_DIVERGENCE_REPORT;
  }

  if (!parsed || typeof parsed !== "object") return EMPTY_DIVERGENCE_REPORT;
  const obj = parsed as Record<string, unknown>;

  const planned_events = Array.isArray(obj.planned_events)
    ? (obj.planned_events as unknown[]).flatMap((e) => {
        if (e && typeof e === "object") {
          const entry = e as Record<string, unknown>;
          if (typeof entry.id === "string" && typeof entry.summary === "string") {
            return [{ id: entry.id, summary: entry.summary }];
          }
        }
        return [];
      })
    : [];

  const actual_events = Array.isArray(obj.actual_events)
    ? (obj.actual_events as unknown[]).flatMap((e) => {
        if (e && typeof e === "object") {
          const entry = e as Record<string, unknown>;
          if (typeof entry.summary === "string") {
            return [{ summary: entry.summary }];
          }
        }
        return [];
      })
    : [];

  const divergences = Array.isArray(obj.divergences)
    ? (obj.divergences as unknown[]).flatMap((e) => {
        if (e && typeof e === "object") {
          const entry = e as Record<string, unknown>;
          if (
            isValidKind(entry.kind) &&
            (entry.planned_ref === null || typeof entry.planned_ref === "string") &&
            (entry.actual_ref === null || typeof entry.actual_ref === "string") &&
            typeof entry.note === "string" &&
            // At least one ref must be populated
            (entry.planned_ref !== null || entry.actual_ref !== null)
          ) {
            return [
              {
                kind: entry.kind,
                planned_ref: entry.planned_ref as string | null,
                actual_ref: entry.actual_ref as string | null,
                note: entry.note,
              } satisfies DivergenceEntry,
            ];
          }
        }
        return [];
      })
    : [];

  return { planned_events, actual_events, divergences };
}

/**
 * Optional standalone utility: re-run divergence analysis from stored text inputs.
 * Useful when callers want to recompute divergence without re-running the full recap.
 * At v1a this is a thin wrapper over parseDivergenceEnvelope; callers must supply
 * pre-parsed JSON (e.g. the stored divergence doc content from disk).
 */
export function detectDivergence(
  _sessionPlan: string,
  storedDivergenceJson: string,
): DivergenceReport {
  return parseDivergenceEnvelope(storedDivergenceJson);
}
