// Shared divergence types — used by recap-generator, recap route, and Chronicle UI.
// Kept separate from campaign.ts so sub-steps 4 and 5 can import without pulling in generator deps.

export type DivergenceKind = "improvised" | "skipped" | "modified";

export interface DivergenceEntry {
  kind: DivergenceKind;
  /** Reference to the planned event (from the planning doc), or null for pure improvisations. */
  planned_ref: string | null;
  /** Reference to what actually happened (from the transcript), or null for pure skips. */
  actual_ref: string | null;
  /** Human-readable note from the LLM describing the divergence. */
  note: string;
}

export interface DivergenceReport {
  /** Planned events extracted from the session planning doc. */
  planned_events: Array<{ id: string; summary: string }>;
  /** Actual events extracted from the transcript. */
  actual_events: Array<{ summary: string }>;
  /** Per-divergence entries comparing planned vs actual. */
  divergences: DivergenceEntry[];
}

export const EMPTY_DIVERGENCE_REPORT: DivergenceReport = {
  planned_events: [],
  actual_events: [],
  divergences: [],
};
