/**
 * rei-card loader / fallback semantics.
 *
 * Plan: docs/week_6/05_02_2026/PLANS/voice-rei-meepo-bridge/ §4 test 1.
 *
 * Asserts:
 *   - A valid card produces a Persona with scope: "meta" and Rei displayName.
 *   - The styleGuard does NOT contain Meepo motifs.
 *   - A missing card returns the fallback Persona (still displayName: "Rei",
 *     still scope: "meta") so wakeword + isolation still hold.
 *   - Invalid JSON / shape mismatch falls back rather than throwing.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { _resetVoiceReiCache, getVoiceReiPersona } from "../personas/voiceRei.js";

let tempDir: string;

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), "voice-rei-test-"));
  process.env.VOICE_REI_ENABLED = "true";
  _resetVoiceReiCache();
});

afterEach(() => {
  delete process.env.VOICE_REI_ENABLED;
  delete process.env.VOICE_REI_CARD_PATH;
  delete process.env.VOICE_REI_ROOM_DIR;
  delete process.env.STREAMER_REI_DIR;
  _resetVoiceReiCache();
  rmSync(tempDir, { recursive: true, force: true });
});

function writeCard(payload: unknown): string {
  const path = join(tempDir, "rei-card.json");
  writeFileSync(path, JSON.stringify(payload), "utf8");
  return path;
}

const validCard = {
  version: 1,
  date: "2026-05-02",
  persona: {
    name: "Rei",
    pronouns: "she/her",
    core_vibe: "Precise, warm, grounded.",
    voice_style: {
      tone: "short and warm",
      max_response_chars: 200,
      avoid: ["emojis", "speaker labels"],
    },
  },
  continuity: ["Working on Voice-Rei bridge today."],
  active_project_hooks: [{ slug: "voice-rei", one_liner: "Temporary voice bridge" }],
  boundaries: {
    identity: "You are Rei speaking through a temporary voice bridge.",
    tools: "No tool use beyond the voice-rei daily log.",
    framing: "This is a temporary bridge until a Rei-native realtime stack exists.",
  },
};

describe("voice_rei rei-card loader", () => {
  test("valid card produces voice_rei persona with scope: meta", () => {
    process.env.VOICE_REI_CARD_PATH = writeCard(validCard);
    const persona = getVoiceReiPersona();
    expect(persona.id).toBe("voice_rei");
    expect(persona.displayName).toBe("Rei");
    expect(persona.scope).toBe("meta");
    expect(persona.identity).toContain("Rei");
    expect(persona.systemGuardrails).toContain("temporary voice bridge");
  });

  test("STREAMER_REI_DIR derives the rei-card path (flat layout)", () => {
    // Post-migration: card lives directly under the Streamer-Rei dir, not under voice-rei/.
    const streamerDir = join(tempDir, "Streamer-Rei");
    mkdirSync(streamerDir, { recursive: true });
    writeFileSync(join(streamerDir, "rei-card.json"), JSON.stringify(validCard), "utf8");

    process.env.STREAMER_REI_DIR = streamerDir;
    const persona = getVoiceReiPersona();

    expect(persona.id).toBe("voice_rei");
    expect(persona.displayName).toBe("Rei");
    // Asserting content unique to the temp card (NOT in FALLBACK_CARD) so
    // the test fails on a silent fallback rather than passing a false positive.
    expect(persona.identity).toContain("Precise, warm, grounded.");

    delete process.env.STREAMER_REI_DIR;
  });

  test("VOICE_REI_ROOM_DIR alias resolves to flat layout (deprecation warned)", () => {
    // Post-migration legacy alias: operators must repoint VOICE_REI_ROOM_DIR
    // at the new flat Streamer-Rei root (not the old rei-room parent).
    const streamerDir = join(tempDir, "Streamer-Rei-via-legacy");
    mkdirSync(streamerDir, { recursive: true });
    writeFileSync(join(streamerDir, "rei-card.json"), JSON.stringify(validCard), "utf8");

    process.env.VOICE_REI_ROOM_DIR = streamerDir;
    const persona = getVoiceReiPersona();

    expect(persona.id).toBe("voice_rei");
    expect(persona.displayName).toBe("Rei");
    expect(persona.identity).toContain("Precise, warm, grounded.");
  });

  test("VOICE_REI_ROOM_DIR alias accepts old pre-move nested rei-room parent", () => {
    const roomDir = join(tempDir, "rei-room");
    const voiceReiDir = join(roomDir, "voice-rei");
    mkdirSync(voiceReiDir, { recursive: true });
    writeFileSync(join(voiceReiDir, "rei-card.json"), JSON.stringify(validCard), "utf8");

    process.env.VOICE_REI_ROOM_DIR = roomDir;
    const persona = getVoiceReiPersona();

    expect(persona.id).toBe("voice_rei");
    expect(persona.identity).toContain("Precise, warm, grounded.");
  });

  test("VOICE_REI_ROOM_DIR alias bridges old rei-room parent to sibling Streamer-Rei after move", () => {
    const hqDir = join(tempDir, "Rei-HQ");
    const roomDir = join(hqDir, "rei-room");
    const streamerDir = join(hqDir, "Streamer-Rei");
    mkdirSync(roomDir, { recursive: true });
    mkdirSync(streamerDir, { recursive: true });
    writeFileSync(join(streamerDir, "rei-card.json"), JSON.stringify(validCard), "utf8");

    process.env.VOICE_REI_ROOM_DIR = roomDir;
    const persona = getVoiceReiPersona();

    expect(persona.id).toBe("voice_rei");
    expect(persona.identity).toContain("Precise, warm, grounded.");
  });

  test("styleGuard does not contain Meepo motifs", () => {
    process.env.VOICE_REI_CARD_PATH = writeCard(validCard);
    const persona = getVoiceReiPersona();
    const guardLower = persona.styleGuard.toLowerCase();
    // styleGuard mentions "meepo" only in the negative ("you are NOT Meepo, never say 'meep'")
    // but explicit Meepo motifs ("bee ate a pea") should not be allowed.
    expect(persona.styleSpec.motifs_forbidden).toBeDefined();
    expect(persona.styleSpec.motifs_forbidden).toContain("meep");
    // No bee-ate-a-pea, gate, bricks-taste motifs in the allowed set.
    expect(guardLower).not.toContain("bee ate a pea");
    expect(guardLower).not.toContain("bricks taste");
  });

  test("missing card returns fallback persona preserving Rei + meta", () => {
    process.env.VOICE_REI_CARD_PATH = join(tempDir, "does-not-exist.json");
    const persona = getVoiceReiPersona();
    expect(persona.id).toBe("voice_rei");
    expect(persona.displayName).toBe("Rei");
    expect(persona.scope).toBe("meta");
    expect(persona.systemGuardrails).toContain("temporary voice bridge");
  });

  test("invalid JSON falls back rather than throwing", () => {
    const path = join(tempDir, "broken.json");
    writeFileSync(path, "{ not valid json", "utf8");
    process.env.VOICE_REI_CARD_PATH = path;
    expect(() => getVoiceReiPersona()).not.toThrow();
    const persona = getVoiceReiPersona();
    expect(persona.displayName).toBe("Rei");
    expect(persona.scope).toBe("meta");
  });

  test("shape mismatch falls back rather than throwing", () => {
    process.env.VOICE_REI_CARD_PATH = writeCard({ version: 1, date: "2026-05-02" });
    expect(() => getVoiceReiPersona()).not.toThrow();
    const persona = getVoiceReiPersona();
    expect(persona.displayName).toBe("Rei");
  });
});
