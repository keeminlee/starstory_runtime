import { describe, expect, test } from "vitest";
import { parseMentions, extractSessionEntityIds, type EntityMentionRow } from "../extract-mentions";

describe("parseMentions", () => {
  test("extracts a single @{name} token", () => {
    expect(parseMentions("Hello @{Aragorn} is here.")).toEqual(["aragorn"]);
  });

  test("extracts multiple tokens and dedupes case-insensitively", () => {
    expect(
      parseMentions("@{Gandalf} met @{Frodo}, then @{gandalf} left."),
    ).toEqual(["gandalf", "frodo"]);
  });

  test("returns empty array for markdown with no tokens", () => {
    expect(parseMentions("Just some plain text.")).toEqual([]);
  });

  test("trims whitespace inside the brackets", () => {
    expect(parseMentions("@{  Bree  }")).toEqual(["bree"]);
  });

  test("ignores empty-content tokens", () => {
    expect(parseMentions("@{} and @{   }")).toEqual([]);
  });

  test("handles multi-word names with spaces", () => {
    expect(parseMentions("@{Lord of the Rings}")).toEqual(["lord of the rings"]);
  });

  test("does not match escaped @ or @ without braces", () => {
    expect(parseMentions("email@domain or @user or @{}")).toEqual([]);
  });
});

describe("extractSessionEntityIds", () => {
  const baseRow: EntityMentionRow = {
    id: "m1",
    campaign_id: "c1",
    entity_id: "e1",
    document_id: "d1",
    session_id: "s1",
    mention_kind: "planning",
    start_offset: null,
    end_offset: null,
    created_at: 0,
  };

  test("returns deduped entity ids", () => {
    const rows: EntityMentionRow[] = [
      { ...baseRow, id: "m1", entity_id: "e1" },
      { ...baseRow, id: "m2", entity_id: "e2" },
      { ...baseRow, id: "m3", entity_id: "e1" },
    ];
    const ids = extractSessionEntityIds(rows);
    expect(ids.sort()).toEqual(["e1", "e2"]);
  });

  test("returns empty array for no mentions", () => {
    expect(extractSessionEntityIds([])).toEqual([]);
  });
});
