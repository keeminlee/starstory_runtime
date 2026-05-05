/**
 * Char -> viseme mapping for Tier 2 lipsync
 * (voice-rei-lipsync-amplitude-and-viseme Phase 3).
 *
 * Heuristic, NOT phoneme alignment. ElevenLabs' /with-timestamps endpoint
 * gives per-character ms-aligned timings; this module maps each character
 * (with English-centric digraph handling) into A/I/U/E/O viseme weights
 * suitable for the VRM standard A/I/U/E/O blendshapes.
 *
 * Lookup rules (per parent plan ADR §Char->viseme mapping, Option α):
 *   - Single-char vowels: a/A -> A; e/E -> E; i/I -> I; o/O -> O; u/U -> U.
 *     weight = 0.85.
 *   - Digraphs (look-ahead one char):
 *       sh/SH -> rest, th/TH -> rest, ch/CH -> rest, ph/PH -> rest,
 *       wh/WH -> U,    ng/NG -> rest, qu/QU -> U,
 *       oo/OO -> U,    ee/EE -> I,    ai/AI -> I,    ay/AY -> I,
 *       oa/OA -> O,    ow/OW -> O,    ie/IE -> I,    igh/IGH -> I,
 *       tion/TION -> rest (tail-of-word soft).
 *   - Consonants & other single chars: rest, weight 0.0.
 *   - Whitespace and punctuation: rest, weight 0.0.
 *
 * Post-processing:
 *   - Apply minimum-duration floor (default 60 ms) per parent R5 jitter
 *     mitigation. Adjacent same-viseme entries are merged.
 *
 * English-only by design (parent R4: voice_rei conversation is English-only).
 * Multilingual phonemizer is parent OQ-5 Option β, deferred.
 */

export type Viseme = "A" | "I" | "U" | "E" | "O" | "rest";

export interface CharAlignment {
  char: string;
  startMs: number;
  endMs: number;
}

export interface VisemeScheduleEntry {
  tMs: number;
  tEndMs: number;
  viseme: Viseme;
  weight: number;
}

interface DigraphRule {
  pattern: string; // lowercased
  viseme: Viseme;
  weight: number;
}

// Order matters: longer digraphs first so "tion" beats "io".
const DIGRAPH_RULES: DigraphRule[] = [
  { pattern: "tion", viseme: "rest", weight: 0.0 },
  { pattern: "igh",  viseme: "I",    weight: 0.85 },
  { pattern: "sh",   viseme: "rest", weight: 0.0 },
  { pattern: "th",   viseme: "rest", weight: 0.0 },
  { pattern: "ch",   viseme: "rest", weight: 0.0 },
  { pattern: "ph",   viseme: "rest", weight: 0.0 },
  { pattern: "wh",   viseme: "U",    weight: 0.65 },
  { pattern: "ng",   viseme: "rest", weight: 0.0 },
  { pattern: "qu",   viseme: "U",    weight: 0.7  },
  { pattern: "oo",   viseme: "U",    weight: 0.85 },
  { pattern: "ee",   viseme: "I",    weight: 0.85 },
  { pattern: "ai",   viseme: "I",    weight: 0.85 },
  { pattern: "ay",   viseme: "I",    weight: 0.85 },
  { pattern: "oa",   viseme: "O",    weight: 0.85 },
  { pattern: "ow",   viseme: "O",    weight: 0.85 },
  { pattern: "ie",   viseme: "I",    weight: 0.85 },
  { pattern: "ea",   viseme: "I",    weight: 0.85 },
  { pattern: "au",   viseme: "O",    weight: 0.85 },
  { pattern: "aw",   viseme: "O",    weight: 0.85 },
  { pattern: "ou",   viseme: "U",    weight: 0.85 },
];

const SINGLE_VOWEL_MAP: Record<string, Viseme> = {
  a: "A", e: "E", i: "I", o: "O", u: "U",
};

interface MapOptions {
  /** Minimum duration per viseme entry (ms). Default 60. */
  minDurationMs?: number;
  /** Vowel weight for single-char vowel matches. Default 0.85. */
  vowelWeight?: number;
}

function lookupAt(
  lowerText: string,
  i: number,
  vowelWeight: number
): { viseme: Viseme; weight: number; consume: number } {
  // Try digraph rules first (longest match wins because list is sorted).
  for (const rule of DIGRAPH_RULES) {
    if (lowerText.startsWith(rule.pattern, i)) {
      return { viseme: rule.viseme, weight: rule.weight, consume: rule.pattern.length };
    }
  }
  const ch = lowerText[i];
  if (SINGLE_VOWEL_MAP[ch]) {
    return { viseme: SINGLE_VOWEL_MAP[ch], weight: vowelWeight, consume: 1 };
  }
  return { viseme: "rest", weight: 0.0, consume: 1 };
}

/**
 * Map per-character timings into a viseme schedule. Adjacent same-viseme
 * entries are merged; entries shorter than `minDurationMs` are extended (or
 * merged) so the avatar doesn't jitter between visually-identical shapes.
 */
export function mapCharactersToVisemes(
  alignment: CharAlignment[],
  opts: MapOptions = {}
): VisemeScheduleEntry[] {
  if (alignment.length === 0) return [];

  const minDurationMs = opts.minDurationMs ?? 60;
  const vowelWeight = opts.vowelWeight ?? 0.85;

  // Reconstruct the text + a per-char start/end-index map so we can
  // look ahead for digraph patterns while preserving timings.
  const lowerText = alignment.map(a => (a.char ?? "").toLowerCase()).join("");

  const raw: VisemeScheduleEntry[] = [];
  let i = 0;
  while (i < alignment.length) {
    const { viseme, weight, consume } = lookupAt(lowerText, i, vowelWeight);
    const span = alignment.slice(i, i + consume);
    const tMs = span[0]?.startMs ?? alignment[i].startMs;
    const tEndMs = span[span.length - 1]?.endMs ?? alignment[i].endMs;
    raw.push({
      tMs,
      tEndMs,
      viseme,
      weight,
    });
    i += consume;
  }

  // Pass 2: merge adjacent same-viseme entries.
  const merged: VisemeScheduleEntry[] = [];
  for (const entry of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.viseme === entry.viseme && Math.abs(prev.tEndMs - entry.tMs) <= 1) {
      prev.tEndMs = entry.tEndMs;
      // Take the higher of the two weights so we don't accidentally fade.
      if (entry.weight > prev.weight) prev.weight = entry.weight;
    } else {
      merged.push({ ...entry });
    }
  }

  // Pass 3: enforce minimum duration. If an entry is shorter than the floor,
  // extend its tEndMs by stealing from the next entry's tMs (or extend off
  // the end if no next entry). If the next entry is the same viseme we'd
  // already have merged in Pass 2, so this only really pulls against
  // different-viseme neighbors.
  for (let k = 0; k < merged.length; k++) {
    const e = merged[k];
    const dur = e.tEndMs - e.tMs;
    if (dur >= minDurationMs) continue;
    const want = minDurationMs - dur;
    const next = merged[k + 1];
    if (next) {
      const slack = Math.max(0, next.tEndMs - next.tMs - 1); // never zero out next
      const take = Math.min(want, slack);
      e.tEndMs += take;
      next.tMs += take;
    } else {
      e.tEndMs += want;
    }
  }

  return merged;
}
