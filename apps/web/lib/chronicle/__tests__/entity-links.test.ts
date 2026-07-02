import { describe, expect, test } from "vitest";
import { linkifyMentions } from "../entity-links";

describe("linkifyMentions", () => {
  test("replaces known mention with compendium link", () => {
    const map = new Map([["gandalf", "e1"]]);
    const out = linkifyMentions("Hello @{Gandalf}.", "my-campaign", map);
    expect(out).toBe("Hello [Gandalf](/campaigns/my-campaign/compendium/e1).");
  });

  test("is case-insensitive on lookup but preserves display name", () => {
    const map = new Map([["frodo", "e-frodo"]]);
    expect(linkifyMentions("@{FRODO}", "c", map)).toBe(
      "[FRODO](/campaigns/c/compendium/e-frodo)",
    );
    expect(linkifyMentions("@{frodo}", "c", map)).toBe(
      "[frodo](/campaigns/c/compendium/e-frodo)",
    );
  });

  test("leaves unknown mentions as plain name text (no link)", () => {
    const map = new Map<string, string>();
    expect(linkifyMentions("@{Stranger}", "c", map)).toBe("Stranger");
  });

  test("handles multiple mentions in one string", () => {
    const map = new Map([
      ["a", "e-a"],
      ["b", "e-b"],
    ]);
    const out = linkifyMentions("@{a} then @{b} then @{c}", "camp", map);
    expect(out).toBe(
      "[a](/campaigns/camp/compendium/e-a) then [b](/campaigns/camp/compendium/e-b) then c",
    );
  });

  test("handles multi-word entity names", () => {
    const map = new Map([["lord of the rings", "e-lotr"]]);
    expect(linkifyMentions("@{Lord of the Rings}", "c", map)).toBe(
      "[Lord of the Rings](/campaigns/c/compendium/e-lotr)",
    );
  });

  test("preserves surrounding markdown", () => {
    const map = new Map([["arag", "e1"]]);
    const out = linkifyMentions("**Bold** @{Arag} *italic*", "c", map);
    expect(out).toBe("**Bold** [Arag](/campaigns/c/compendium/e1) *italic*");
  });

  test("passes through text with no mentions", () => {
    expect(linkifyMentions("plain text", "c", new Map())).toBe("plain text");
  });
});
