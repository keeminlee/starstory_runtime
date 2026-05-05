/**
 * Tier 1 amplitude envelope writer (voice-rei-lipsync-amplitude-and-viseme Phase 2).
 *
 * Decodes an MP3 buffer to PCM via the ffmpeg binary shipped by `ffmpeg-static`,
 * then computes a per-frame RMS envelope normalized to [0, 1] with directional
 * exponential smoothing (open faster than close).
 *
 * ADR-2 Option (a) Node-side ffmpeg. ffmpeg-static is already a meepo-bot
 * dependency (see package.json). On Windows the binary is `ffmpeg.exe` under
 * node_modules/ffmpeg-static/. If `require('ffmpeg-static')` returns null
 * (binary discovery failed — e.g. AV quarantined the unsigned exe), the caller
 * (voiceReply.ts) logs a single warning and falls back to the binary path.
 * The documented escalation per parent plan A4 is to switch decode-host to
 * Option (b) Python sidecar.
 *
 * Output shape matches `speaking_state.schema.json` `envelope[]`:
 *   Array<{ tMs: number, mouthOpen: number }>
 */

import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require_ = createRequire(import.meta.url);

export interface ComputeEnvelopeOptions {
  /** Frame rate for the envelope (default 30 Hz). */
  fps?: number;
  /** Optional gain multiplier applied to mouthOpen before clamping. */
  gain?: number;
  /** Directional smoothing alpha for the open transition (default 0.6). */
  openAlpha?: number;
  /** Directional smoothing alpha for the close transition (default 0.2). */
  closeAlpha?: number;
}

export interface EnvelopeFrame {
  tMs: number;
  mouthOpen: number;
}

export interface EnvelopeResult {
  envelope: EnvelopeFrame[];
  durationMs: number;
}

let _ffmpegPath: string | null | undefined;

function resolveFfmpegPath(): string | null {
  if (_ffmpegPath !== undefined) return _ffmpegPath;
  try {
    const mod = require_("ffmpeg-static");
    // ffmpeg-static exports the path string directly.
    if (typeof mod === "string") {
      _ffmpegPath = mod;
    } else if (typeof mod?.default === "string") {
      _ffmpegPath = mod.default;
    } else {
      _ffmpegPath = null;
    }
  } catch {
    _ffmpegPath = null;
  }
  return _ffmpegPath ?? null;
}

/**
 * Decode the MP3 buffer to mono PCM s16le @ 44.1 kHz via ffmpeg pipe.
 * Throws if ffmpeg binary is unavailable, the spawn fails, or ffmpeg exits
 * non-zero. Caller is expected to catch and fall back.
 */
async function decodeMp3ToPcm(mp3Buffer: Buffer): Promise<{ pcm: Int16Array; sampleRateHz: number }> {
  const ffmpegPath = resolveFfmpegPath();
  if (!ffmpegPath) {
    throw new Error(
      "ffmpeg-static binary unavailable; per voice-rei-lipsync ADR-2 escalation, fall back to Python sidecar (Option b)"
    );
  }

  const sampleRateHz = 44100;

  return await new Promise((resolve, reject) => {
    const proc = spawn(
      ffmpegPath,
      [
        "-loglevel", "error",
        "-i", "pipe:0",
        "-f", "s16le",
        "-acodec", "pcm_s16le",
        "-ac", "1",
        "-ar", String(sampleRateHz),
        "pipe:1",
      ],
      { stdio: ["pipe", "pipe", "pipe"] }
    );

    const chunks: Buffer[] = [];
    let stderr = "";

    proc.stdout.on("data", (c: Buffer) => chunks.push(c));
    proc.stderr.on("data", (c: Buffer) => { stderr += c.toString("utf8"); });
    proc.on("error", reject);
    proc.on("close", (code: number | null) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(0, 240)}`));
        return;
      }
      const buf = Buffer.concat(chunks);
      // s16le -> Int16Array via aligned typed-array view.
      const aligned = Buffer.alloc(buf.length);
      buf.copy(aligned);
      const pcm = new Int16Array(
        aligned.buffer,
        aligned.byteOffset,
        Math.floor(aligned.byteLength / 2)
      );
      resolve({ pcm, sampleRateHz });
    });

    proc.stdin.on("error", () => { /* swallow EPIPE on early ffmpeg exit */ });
    proc.stdin.end(mp3Buffer);
  });
}

/**
 * Compute per-frame RMS envelope from mono PCM s16le.
 * - Frame size = sampleRateHz / fps (e.g. 1470 samples per frame at 30 Hz / 44.1 kHz).
 * - Peak-normalized per utterance (loudest frame -> 1.0).
 * - Directional smoothing: opens fast (openAlpha), closes slow (closeAlpha).
 */
function computeRmsEnvelope(
  pcm: Int16Array,
  sampleRateHz: number,
  opts: Required<Pick<ComputeEnvelopeOptions, "fps" | "gain" | "openAlpha" | "closeAlpha">>
): EnvelopeFrame[] {
  const samplesPerFrame = Math.max(1, Math.floor(sampleRateHz / opts.fps));
  const numFrames = Math.max(1, Math.floor(pcm.length / samplesPerFrame));
  const frameMs = 1000 / opts.fps;

  // Pass 1: compute raw RMS per frame.
  const raw = new Float32Array(numFrames);
  let peak = 0;
  for (let i = 0; i < numFrames; i++) {
    let sumSquares = 0;
    const start = i * samplesPerFrame;
    const end = start + samplesPerFrame;
    for (let j = start; j < end; j++) {
      const s = pcm[j] / 32768; // normalize s16 to [-1, 1]
      sumSquares += s * s;
    }
    const rms = Math.sqrt(sumSquares / samplesPerFrame);
    raw[i] = rms;
    if (rms > peak) peak = rms;
  }

  // Peak-normalize so the loudest frame = 1.0 (R3 mitigation: quiet TTS won't
  // produce all-near-zero envelopes).
  const peakInv = peak > 1e-6 ? 1 / peak : 0;

  // Pass 2: directional exponential smoothing.
  const out: EnvelopeFrame[] = new Array(numFrames);
  let smoothed = 0;
  for (let i = 0; i < numFrames; i++) {
    const target = Math.min(1, raw[i] * peakInv * opts.gain);
    const alpha = target > smoothed ? opts.openAlpha : opts.closeAlpha;
    smoothed = smoothed + alpha * (target - smoothed);
    if (smoothed < 0) smoothed = 0;
    if (smoothed > 1) smoothed = 1;
    out[i] = {
      tMs: Math.round(i * frameMs),
      mouthOpen: Number(smoothed.toFixed(4)),
    };
  }
  return out;
}

/**
 * Decode mp3 -> PCM and compute the amplitude envelope.
 * Throws on decode failure; caller falls back to binary path.
 */
export async function computeEnvelope(
  mp3Buffer: Buffer,
  opts: ComputeEnvelopeOptions = {}
): Promise<EnvelopeResult> {
  const fps = opts.fps ?? 30;
  const gain = opts.gain ?? 1.0;
  const openAlpha = opts.openAlpha ?? 0.6;
  const closeAlpha = opts.closeAlpha ?? 0.2;

  const { pcm, sampleRateHz } = await decodeMp3ToPcm(mp3Buffer);
  const envelope = computeRmsEnvelope(pcm, sampleRateHz, { fps, gain, openAlpha, closeAlpha });
  const durationMs = Math.round((pcm.length / sampleRateHz) * 1000);

  return { envelope, durationMs };
}
