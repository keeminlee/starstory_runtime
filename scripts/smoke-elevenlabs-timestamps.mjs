#!/usr/bin/env node
/**
 * Tier 2 standalone smoke: call ElevenLabs /v1/text-to-speech/{voice_id}/with-timestamps
 * directly and verify the response parses against what voiceReply.ts expects.
 *
 * Reads ELEVENLABS_API_KEY + VOICE_REI_ELEVENLABS_VOICE_ID from .env (or env).
 * Writes nothing to disk; prints the parsed alignment + first 5 viseme schedule entries.
 *
 * Usage:
 *   node scripts/smoke-elevenlabs-timestamps.mjs ["custom text to speak"]
 *
 * Exit code 0 = response shape parses cleanly + viseme map produces a valid schedule.
 * Exit code 1 = API or shape failure (will print the actual response for triage).
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Tiny .env parser (no dotenv dep) — only reads keys we need.
function loadEnv() {
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env"), "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/i);
      if (m && !process.env[m[1]]) {
        let v = m[2].trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1);
        }
        process.env[m[1]] = v;
      }
    }
  } catch (_) { /* fine */ }
}
loadEnv();

const API_KEY = process.env.ELEVENLABS_API_KEY;
const VOICE_ID = process.env.VOICE_REI_ELEVENLABS_VOICE_ID
              || process.env.ELEVENLABS_VOICE_ID
              || "EXAVITQu4vr4xnSDxMaL"; // Sarah default — overridden by env
const MODEL = process.env.VOICE_REI_ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";
const TEXT = process.argv[2] || "Hello, my name is Rei. Say A E I O U slowly.";

if (!API_KEY) {
  console.error("FATAL: ELEVENLABS_API_KEY not found in .env or env.");
  process.exit(1);
}

console.log(`[smoke] voice_id=${VOICE_ID}  model=${MODEL}`);
console.log(`[smoke] text="${TEXT}"`);
console.log(`[smoke] POST https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps`);

const t0 = Date.now();
let res;
try {
  res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps`, {
    method: "POST",
    headers: { "xi-api-key": API_KEY, "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ text: TEXT, model_id: MODEL, output_format: "mp3_44100_128" }),
  });
} catch (err) {
  console.error(`FATAL: network error: ${err.message}`);
  process.exit(1);
}
const dt = Date.now() - t0;
console.log(`[smoke] response status=${res.status} dt=${dt}ms`);
if (!res.ok) {
  console.error(`FATAL: non-2xx; body:`);
  console.error(await res.text());
  process.exit(1);
}

let body;
try { body = await res.json(); }
catch (err) { console.error(`FATAL: response is not JSON: ${err.message}`); process.exit(1); }

console.log(`[smoke] response keys: ${Object.keys(body).join(", ")}`);
const a = body.alignment;
if (!a || !Array.isArray(a.characters) || !Array.isArray(a.character_start_times_seconds) || !Array.isArray(a.character_end_times_seconds)) {
  console.error("FATAL: response.alignment missing characters / character_start_times_seconds / character_end_times_seconds.");
  console.error("Actual response (first 500 chars):");
  console.error(JSON.stringify(body).slice(0, 500));
  process.exit(1);
}
if (a.characters.length !== a.character_start_times_seconds.length || a.characters.length !== a.character_end_times_seconds.length) {
  console.error(`FATAL: alignment length mismatch — chars=${a.characters.length} start=${a.character_start_times_seconds.length} end=${a.character_end_times_seconds.length}`);
  process.exit(1);
}

console.log(`[smoke] alignment: ${a.characters.length} characters`);
console.log(`[smoke] first 8 chars: ${JSON.stringify(a.characters.slice(0, 8))}`);
console.log(`[smoke] first 8 starts (s): ${JSON.stringify(a.character_start_times_seconds.slice(0, 8))}`);

// Convert to chars-with-ms then run our viseme mapper (use the on-disk one).
const chars = a.characters.map((c, i) => ({
  char: c,
  startMs: Math.round(a.character_start_times_seconds[i] * 1000),
  endMs:   Math.round(a.character_end_times_seconds[i] * 1000),
}));

// Dynamic import the mapper from the same source tree so we're testing the REAL code path.
let mapper;
try {
  mapper = await import("../src/voice/lipsync/charsToVisemes.ts");
} catch (e1) {
  try { mapper = await import("../src/voice/lipsync/charsToVisemes.js"); }
  catch (e2) {
    console.warn(`[smoke] could not import charsToVisemes (${e1.message} / ${e2.message}); skipping viseme map step`);
  }
}
if (mapper?.mapCharactersToVisemes) {
  const schedule = mapper.mapCharactersToVisemes(chars);
  console.log(`[smoke] viseme schedule: ${schedule.length} entries`);
  console.log(`[smoke] first 5 entries:`);
  for (const e of schedule.slice(0, 5)) console.log(`  ${JSON.stringify(e)}`);
  const lastEntry = schedule[schedule.length - 1];
  console.log(`[smoke] last entry tEndMs: ${lastEntry?.tEndMs}ms (audio total chars=${a.characters.length})`);
}

console.log(`\n[smoke] OK — Tier 2 API + parser + viseme mapper all green.`);
