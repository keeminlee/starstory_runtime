/**
 * Wakeword isolation tests for the voice_rei persona.
 *
 * Plan: docs/week_6/05_02_2026/PLANS/voice-rei-meepo-bridge/ §4 test 3.
 *
 * Asserts:
 *   - "hey rei" wakes voice_rei.
 *   - "hey meepo" does NOT wake voice_rei (data-layer identity isolation).
 *   - "hey meepo" still wakes meta_meepo / xoblob (no regression).
 */

import { afterEach, beforeEach, describe, expect, test } from "vitest";

process.env.DISCORD_TOKEN ??= "test-token";
process.env.OPENAI_API_KEY ??= "test-openai-key";

import { hasMeepoInLine, isAddressedToMeepo, isLatchAnchor } from "../voice/wakeword.js";
import { _resetVoiceReiCache } from "../personas/voiceRei.js";

describe("voice_rei wakeword isolation", () => {
  beforeEach(() => {
    process.env.STREAMER_REI_ENABLED = "true";
    // Point the loader at the canonical card. Pre-migration: G:/Rei-HQ/rei-room/voice-rei/.
    // Post-migration: G:/Rei-HQ/Streamer-Rei/. The persona loads fallback if the path
    // does not exist, which still satisfies the wakeword tests below (displayName: "Rei").
    process.env.STREAMER_REI_CARD_PATH = "G:/Rei-HQ/rei-room/voice-rei/rei-card.json";
    _resetVoiceReiCache();
  });

  afterEach(() => {
    delete process.env.STREAMER_REI_ENABLED;
    delete process.env.STREAMER_REI_CARD_PATH;
    delete process.env.VOICE_REI_ENABLED;
    delete process.env.VOICE_REI_CARD_PATH;
    _resetVoiceReiCache();
  });

  test('"hey rei" triggers latch and address for voice_rei', () => {
    expect(isLatchAnchor("hey rei what's the plan", "voice_rei")).toBe(true);
    expect(isAddressedToMeepo("hey rei what's the plan", "voice_rei")).toBe(true);
  });

  test('"hey meepo" does NOT trigger when voice_rei is active', () => {
    expect(isLatchAnchor("hey meepo what's the plan", "voice_rei")).toBe(false);
    expect(isAddressedToMeepo("hey meepo what's the plan", "voice_rei")).toBe(false);
    expect(hasMeepoInLine("meepo are you there", "voice_rei")).toBe(false);
  });

  test('"hey meepo" still triggers under meta_meepo (no regression)', () => {
    expect(isLatchAnchor("hey meepo what's the plan", "meta_meepo")).toBe(true);
    expect(isAddressedToMeepo("hey meepo what's the plan", "meta_meepo")).toBe(true);
  });

  test('xoblob retains "meepo" alias (existing-Meepo-form behavior preserved)', () => {
    // The Architect note 1 carry-forward: confirm the wakeword change did not
    // strip "meepo" from non-voice_rei personas. Xoblob's displayName is a long
    // string, so "meepo" is the practical wakeword and must stay in its set.
    expect(isLatchAnchor("hey meepo where are we", "xoblob")).toBe(true);
    expect(isAddressedToMeepo("hey meepo where are we", "xoblob")).toBe(true);
  });

  test('utterance with "rei" wakes voice_rei via hasMeepoInLine semantics', () => {
    expect(hasMeepoInLine("rei can you help me", "voice_rei")).toBe(true);
  });
});
