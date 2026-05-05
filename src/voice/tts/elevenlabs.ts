/**
 * ElevenLabs TTS Provider — Voice-Rei opt-in.
 *
 * Used when `cfg.voiceRei.ttsProvider === "elevenlabs"`. The voice_id is
 * resolved per-call via `opts.voice` (so voiceReply.ts can pass it from
 * `cfg.voiceRei.elevenlabsVoiceId`); falls back to the constructor default
 * (also from cfg) when omitted.
 *
 * Output: MP3 (default ElevenLabs format) — matches the existing Discord
 * playback pipeline, which already decodes MP3 → PCM via prism-media in
 * `speaker.ts`. No new playback wiring needed.
 *
 * Plan: docs/week_6/05_02_2026/PLANS/voice-rei-meepo-bridge/
 */

import { log } from "../../utils/logger.js";
import {
  TtsProvider,
  TtsSynthesizeOptions,
  TtsSynthesizeWithTimestampsResult,
} from "./provider.js";
import { cfg } from "../../config/env.js";
import { MeepoError } from "../../errors/meepoError.js";

/**
 * Typed error thrown when /with-timestamps response shape doesn't match
 * the expected ElevenLabs contract. Caller (voiceReply.ts) catches this
 * and falls back to Tier 1 amplitude per parent A.8 contract.
 */
export class ElevenLabsTimestampError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ElevenLabsTimestampError";
  }
}

const ttsLog = log.withScope("tts-elevenlabs");

const ELEVENLABS_API = "https://api.elevenlabs.io/v1/text-to-speech";

export class ElevenLabsTtsProvider implements TtsProvider {
  private apiKey: string;
  private modelId: string;
  private defaultVoiceId: string;
  private stability: number;
  private similarityBoost: number;
  private style: number;
  private useSpeakerBoost: boolean;

  constructor() {
    this.apiKey = cfg.elevenlabs.apiKey;
    this.modelId = cfg.elevenlabs.modelId;
    this.defaultVoiceId = cfg.voiceRei.elevenlabsVoiceId;
    this.stability = cfg.elevenlabs.stability;
    this.similarityBoost = cfg.elevenlabs.similarityBoost;
    this.style = cfg.elevenlabs.style;
    this.useSpeakerBoost = cfg.elevenlabs.useSpeakerBoost;

    if (cfg.voice.debug) {
      ttsLog.debug(
        `ElevenLabs provider initialized: model=${this.modelId}, defaultVoice=${this.defaultVoiceId || "(unset)"}`
      );
    }
  }

  async synthesize(text: string, opts?: TtsSynthesizeOptions): Promise<Buffer> {
    if (!text || text.trim() === "") {
      return Buffer.alloc(0);
    }

    if (!this.apiKey) {
      throw new MeepoError("ERR_TTS_FAILED", {
        message: "ElevenLabs TTS: ELEVENLABS_API_KEY is not set",
      });
    }

    const voiceId = opts?.voice && opts.voice.trim().length > 0 ? opts.voice : this.defaultVoiceId;
    if (!voiceId) {
      throw new MeepoError("ERR_TTS_FAILED", {
        message: "ElevenLabs TTS: no voice_id (set VOICE_REI_ELEVENLABS_VOICE_ID or pass opts.voice)",
      });
    }

    const url = `${ELEVENLABS_API}/${encodeURIComponent(voiceId)}`;
    const body = {
      text: text.trim(),
      model_id: this.modelId,
      voice_settings: {
        stability: this.stability,
        similarity_boost: this.similarityBoost,
        style: this.style,
        use_speaker_boost: this.useSpeakerBoost,
      },
    };

    if (cfg.voice.debug) {
      ttsLog.debug(
        `Synthesizing ${text.length} chars, voice=${voiceId}, model=${this.modelId}`
      );
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "xi-api-key": this.apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify(body),
      });
    } catch (err: any) {
      const message = err?.message ?? String(err);
      ttsLog.error(`ElevenLabs network error: ${message}`);
      throw new MeepoError("ERR_TTS_FAILED", {
        message: `ElevenLabs network error: ${message}`,
        cause: err,
        metadata: { voiceId, model: this.modelId },
      });
    }

    if (!response.ok) {
      let errorBody = "";
      try { errorBody = await response.text(); } catch { /* ignore */ }
      const summary = errorBody.length > 0 ? errorBody.slice(0, 240) : `${response.status} ${response.statusText}`;
      ttsLog.error(`ElevenLabs API ${response.status}: ${summary}`);
      throw new MeepoError("ERR_TTS_FAILED", {
        message: `ElevenLabs API ${response.status}: ${summary}`,
        metadata: { voiceId, model: this.modelId, status: response.status },
      });
    }

    const arrayBuf = await response.arrayBuffer();
    const buf = Buffer.from(arrayBuf);

    if (cfg.voice.debug) {
      ttsLog.debug(`ElevenLabs synthesis complete: ${buf.length} bytes of MP3 audio`);
    }

    return buf;
  }

  /**
   * Tier 2 lipsync entry point (voice-rei-lipsync-amplitude-and-viseme Phase 3).
   * Calls the `/v1/text-to-speech/{voice_id}/with-timestamps` endpoint instead
   * of the standard endpoint. Returns mp3 + per-character ms-aligned timings.
   *
   * Response shape (per ElevenLabs docs at time of writing):
   *   {
   *     "audio_base64": "<base64-mp3>",
   *     "alignment": {
   *       "characters": ["H", "e", ...],
   *       "character_start_times_seconds": [0.0, 0.05, ...],
   *       "character_end_times_seconds":   [0.05, 0.12, ...]
   *     }
   *   }
   *
   * Defensive parsing: any missing field throws `ElevenLabsTimestampError`
   * so the caller can fall back to Tier 1 amplitude path.
   */
  async synthesizeWithTimestamps(
    text: string,
    opts?: TtsSynthesizeOptions
  ): Promise<TtsSynthesizeWithTimestampsResult> {
    if (!text || text.trim() === "") {
      return { audio: Buffer.alloc(0), alignment: [] };
    }

    if (!this.apiKey) {
      throw new MeepoError("ERR_TTS_FAILED", {
        message: "ElevenLabs TTS: ELEVENLABS_API_KEY is not set",
      });
    }

    const voiceId = opts?.voice && opts.voice.trim().length > 0 ? opts.voice : this.defaultVoiceId;
    if (!voiceId) {
      throw new MeepoError("ERR_TTS_FAILED", {
        message: "ElevenLabs TTS: no voice_id (set VOICE_REI_ELEVENLABS_VOICE_ID or pass opts.voice)",
      });
    }

    const url = `${ELEVENLABS_API}/${encodeURIComponent(voiceId)}/with-timestamps`;
    const body = {
      text: text.trim(),
      model_id: this.modelId,
      voice_settings: {
        stability: this.stability,
        similarity_boost: this.similarityBoost,
        style: this.style,
        use_speaker_boost: this.useSpeakerBoost,
      },
    };

    if (cfg.voice.debug) {
      ttsLog.debug(
        `Synthesizing-with-timestamps ${text.length} chars, voice=${voiceId}, model=${this.modelId}`
      );
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "xi-api-key": this.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (err: any) {
      const message = err?.message ?? String(err);
      ttsLog.error(`ElevenLabs /with-timestamps network error: ${message}`);
      throw new MeepoError("ERR_TTS_FAILED", {
        message: `ElevenLabs /with-timestamps network error: ${message}`,
        cause: err,
        metadata: { voiceId, model: this.modelId, endpoint: "with-timestamps" },
      });
    }

    if (!response.ok) {
      let errorBody = "";
      try { errorBody = await response.text(); } catch { /* ignore */ }
      const summary = errorBody.length > 0 ? errorBody.slice(0, 240) : `${response.status} ${response.statusText}`;
      ttsLog.error(`ElevenLabs /with-timestamps API ${response.status}: ${summary}`);
      throw new MeepoError("ERR_TTS_FAILED", {
        message: `ElevenLabs /with-timestamps API ${response.status}: ${summary}`,
        metadata: { voiceId, model: this.modelId, status: response.status, endpoint: "with-timestamps" },
      });
    }

    let payload: any;
    try {
      payload = await response.json();
    } catch (err: any) {
      throw new ElevenLabsTimestampError(
        `ElevenLabs /with-timestamps returned non-JSON: ${err?.message ?? err}`
      );
    }

    const audioB64 = payload?.audio_base64;
    const alignmentRaw = payload?.alignment;
    if (typeof audioB64 !== "string" || audioB64.length === 0) {
      throw new ElevenLabsTimestampError(
        `ElevenLabs /with-timestamps response missing audio_base64`
      );
    }
    if (
      !alignmentRaw
      || !Array.isArray(alignmentRaw.characters)
      || !Array.isArray(alignmentRaw.character_start_times_seconds)
      || !Array.isArray(alignmentRaw.character_end_times_seconds)
    ) {
      throw new ElevenLabsTimestampError(
        `ElevenLabs /with-timestamps response missing alignment.characters or *_seconds arrays`
      );
    }

    const chars: string[] = alignmentRaw.characters;
    const starts: number[] = alignmentRaw.character_start_times_seconds;
    const ends: number[] = alignmentRaw.character_end_times_seconds;
    if (chars.length === 0 || chars.length !== starts.length || chars.length !== ends.length) {
      throw new ElevenLabsTimestampError(
        `ElevenLabs /with-timestamps alignment array lengths mismatch: chars=${chars.length} starts=${starts.length} ends=${ends.length}`
      );
    }

    const alignment = chars.map((char, i) => ({
      char: typeof char === "string" ? char : String(char ?? ""),
      startMs: Math.round(Number(starts[i] ?? 0) * 1000),
      endMs: Math.round(Number(ends[i] ?? 0) * 1000),
    }));

    const audio = Buffer.from(audioB64, "base64");

    if (cfg.voice.debug) {
      ttsLog.debug(
        `ElevenLabs /with-timestamps complete: ${audio.length} bytes mp3, ${alignment.length} char alignments`
      );
    }

    return { audio, alignment };
  }
}

let elevenlabsProviderPromise: Promise<TtsProvider> | null = null;

/**
 * Lazy singleton for the ElevenLabs provider. Only constructed when
 * voiceReply.ts asks for it (i.e. when voice_rei is active and
 * cfg.voiceRei.ttsProvider === "elevenlabs"). Mirrors getTtsProvider().
 */
export async function getElevenLabsTtsProvider(): Promise<TtsProvider> {
  if (elevenlabsProviderPromise) return elevenlabsProviderPromise;
  elevenlabsProviderPromise = Promise.resolve(new ElevenLabsTtsProvider());
  return elevenlabsProviderPromise;
}

/** Test-only: clear the cached provider. */
export function _resetElevenLabsTtsProvider(): void {
  elevenlabsProviderPromise = null;
}
