import { describe, expect, test } from "vitest";
import { parseDivergenceEnvelope } from "../divergence-detector";
import { EMPTY_DIVERGENCE_REPORT } from "@/lib/types/divergence";

describe("parseDivergenceEnvelope", () => {
  test("parses a well-formed envelope", () => {
    const raw = JSON.stringify({
      planned_events: [{ id: "p1", summary: "meet the king" }],
      actual_events: [{ summary: "met the king" }],
      divergences: [
        { kind: "modified", planned_ref: "p1", actual_ref: null, note: "king was asleep" },
      ],
    });
    const out = parseDivergenceEnvelope(raw);
    expect(out.planned_events).toEqual([{ id: "p1", summary: "meet the king" }]);
    expect(out.actual_events).toEqual([{ summary: "met the king" }]);
    expect(out.divergences).toEqual([
      { kind: "modified", planned_ref: "p1", actual_ref: null, note: "king was asleep" },
    ]);
  });

  test("returns EMPTY_DIVERGENCE_REPORT on invalid JSON", () => {
    expect(parseDivergenceEnvelope("not json at all")).toEqual(EMPTY_DIVERGENCE_REPORT);
  });

  test("returns empty arrays for missing fields", () => {
    expect(parseDivergenceEnvelope("{}")).toEqual({
      planned_events: [],
      actual_events: [],
      divergences: [],
    });
  });

  test("drops malformed planned_events entries", () => {
    const raw = JSON.stringify({
      planned_events: [
        { id: "p1", summary: "ok" },
        { id: 42, summary: "bad id type" },
        { summary: "missing id" },
        "not an object",
      ],
    });
    const out = parseDivergenceEnvelope(raw);
    expect(out.planned_events).toEqual([{ id: "p1", summary: "ok" }]);
  });

  test("drops divergences with no refs populated", () => {
    const raw = JSON.stringify({
      divergences: [
        { kind: "improvised", planned_ref: null, actual_ref: null, note: "nope" },
        { kind: "improvised", planned_ref: null, actual_ref: "a1", note: "ok" },
      ],
    });
    const out = parseDivergenceEnvelope(raw);
    expect(out.divergences).toHaveLength(1);
    expect(out.divergences[0].note).toBe("ok");
  });

  test("drops divergences with invalid kind", () => {
    const raw = JSON.stringify({
      divergences: [
        { kind: "invented", planned_ref: "p1", actual_ref: null, note: "bad kind" },
        { kind: "improvised", planned_ref: "p1", actual_ref: null, note: "good" },
      ],
    });
    const out = parseDivergenceEnvelope(raw);
    expect(out.divergences).toHaveLength(1);
    expect(out.divergences[0].kind).toBe("improvised");
  });

  test("accepts all three valid divergence kinds", () => {
    const raw = JSON.stringify({
      divergences: [
        { kind: "improvised", planned_ref: null, actual_ref: "a1", note: "x" },
        { kind: "skipped", planned_ref: "p1", actual_ref: null, note: "y" },
        { kind: "modified", planned_ref: "p1", actual_ref: "a1", note: "z" },
      ],
    });
    expect(parseDivergenceEnvelope(raw).divergences).toHaveLength(3);
  });
});
