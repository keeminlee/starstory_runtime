/**
 * shouldInjectIdentityContext isolation for voice_rei.
 *
 * Plan: docs/week_6/05_02_2026/PLANS/voice-rei-meepo-bridge/ §4 test 4.
 *
 * Asserts:
 *   - voice_rei never receives DM identity injection (DM_DISPLAY_NAME_KEY).
 *   - Existing diegetic personas continue to suppress.
 *   - meta_meepo continues to receive injection (no regression).
 */

import { describe, expect, test } from "vitest";

import { shouldInjectIdentityContext } from "../llm/promptPolicy.js";

describe("shouldInjectIdentityContext", () => {
  test("voice_rei never receives DM identity injection", () => {
    expect(shouldInjectIdentityContext({ personaId: "voice_rei" })).toBe(false);
    expect(shouldInjectIdentityContext({ personaId: "voice_rei", isMetaPrompt: true })).toBe(false);
    expect(shouldInjectIdentityContext({ personaId: "voice_rei", modeAtStart: "canon" })).toBe(false);
  });

  test("diegetic personas still suppress (no regression)", () => {
    for (const id of ["diegetic_meepo", "xoblob", "rei", "meepo"]) {
      expect(shouldInjectIdentityContext({ personaId: id })).toBe(false);
    }
  });

  test("meta_meepo still receives identity injection", () => {
    expect(shouldInjectIdentityContext({ personaId: "meta_meepo" })).toBe(true);
  });

  test("canon mode for non-diegetic non-voice_rei persona injects", () => {
    expect(shouldInjectIdentityContext({ personaId: "unknown_meta", modeAtStart: "canon" })).toBe(true);
  });
});
