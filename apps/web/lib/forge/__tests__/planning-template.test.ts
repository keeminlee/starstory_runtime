import { describe, expect, test } from "vitest";
import {
  buildPlanningTemplate,
  planningDocFilename,
  planningDocPath,
} from "../planning-template";

describe("buildPlanningTemplate", () => {
  test("pads session number to 2 digits", () => {
    const out = buildPlanningTemplate(3, "Meet the King");
    expect(out).toContain("# Session 03: Meet the King");
  });

  test("does not mangle 2-digit session numbers", () => {
    const out = buildPlanningTemplate(12, "t");
    expect(out).toMatch(/^# Session 12:/);
  });

  test("contains all five required sections", () => {
    const out = buildPlanningTemplate(1, "x");
    expect(out).toContain("## Objectives");
    expect(out).toContain("## NPCs expected");
    expect(out).toContain("## Locations");
    expect(out).toContain("## Encounter sketches");
    expect(out).toContain("## Notes");
  });

  test("ends with a trailing newline", () => {
    const out = buildPlanningTemplate(1, "x");
    expect(out.endsWith("\n")).toBe(true);
  });
});

describe("planningDocFilename", () => {
  test("pads to 2 digits", () => {
    expect(planningDocFilename(3)).toBe("session_03.md");
    expect(planningDocFilename(12)).toBe("session_12.md");
  });

  test("handles session 1", () => {
    expect(planningDocFilename(1)).toBe("session_01.md");
  });
});

describe("planningDocPath", () => {
  test("prefixes with planning/", () => {
    expect(planningDocPath(3)).toBe("planning/session_03.md");
  });
});
