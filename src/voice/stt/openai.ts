/**
 * OpenAI Whisper STT Provider (Task 3.1)
 *
 * Integrates OpenAI's Audio → transcriptions endpoint.
 * Reuses the same OpenAI singleton from llm/client.ts.
 * 
 * Includes retry logic (Task 3.5) for transient errors.
 */

import { getOpenAIClient } from "../../llm/client.js";
import { log } from "../../utils/logger.js";
import { SttProvider } from "./provider.js";
import { pcmToWav } from "./wav.js";
import { toFile } from "openai/uploads";
import { cfg } from "../../config/env.js";
import type { SttTranscriptionMeta } from "./provider.js";
import { buildSttPromptFromNames, getGuildSttPrompt, parsePromptNames } from "./promptState.js";
import { getEffectivePersonaId } from "../../meepo/personaState.js";
import { getPersona } from "../../personas/index.js";
import { getVoiceReiSampleLines } from "../../personas/voiceRei.js";
import { MeepoError } from "../../errors/meepoError.js";

/**
 * Resolve the active persona for the given guild, returning null on any failure.
 * Used to bias Whisper toward the bot's name (load-bearing for voice_rei
 * wakeword — Whisper's English bias favors "Ray" over "Rei").
 */
function getActivePersonaForStt(
  guildId: string | null | undefined
): { id: string; displayName: string } | null {
  if (!guildId) return null;
  try {
    const personaId = getEffectivePersonaId(guildId);
    const persona = getPersona(personaId);
    const displayName = persona?.displayName?.trim();
    if (!displayName) return null;
    return { id: persona.id, displayName };
  } catch {
    return null;
  }
}

const sttLog = log.withScope("stt");

/**
 * Check if an error is retryable (429/5xx/network).
 */
function isRetryableError(err: any): boolean {
  const status = err.status ?? 0;
  // Retry on: 429 (rate limit), 5xx (server error), or network errors
  return (
    status === 429 ||
    (status >= 500 && status < 600) ||
    err.code === "ECONNRESET" ||
    err.code === "ETIMEDOUT"
  );
}

/**
 * Delay with jitter (ms).
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class OpenAiSttProvider implements SttProvider {
  private model: string;
  private language: string;

  constructor() {
    this.model = cfg.stt.model;
    this.language = cfg.stt.language;

    if (cfg.voice.debug) {
      sttLog.debug(
        `OpenAI provider initialized: model=${this.model}, language=${this.language}${cfg.stt.prompt ? ", prompt enabled" : ""}`
      );
    }
  }

  /**
   * Downmix stereo PCM to mono by averaging L and R channels.
   * Improves STT clarity on speech models.
   * Handles alignment: ensures output is aligned to sample boundaries.
   */
  private downmixToMono(pcm: Buffer, originalChannels: number): Buffer {
    if (originalChannels === 1) return pcm;

    // Assuming 16-bit samples (2 bytes per sample)
    const bytesPerFrame = originalChannels * 2;
    
    // **FIX: Clamp to aligned length (must be multiple of bytesPerFrame)**
    const alignedBytes = pcm.length - (pcm.length % bytesPerFrame);
    
    if (alignedBytes <= 0) {
      // Not enough data for even one frame, return empty mono buffer
      return Buffer.alloc(0);
    }

    const samples = alignedBytes / 2; // Total 16-bit samples
    const monoBuffer = Buffer.alloc((samples / originalChannels) * 2);

    for (let i = 0; i < samples; i += originalChannels) {
      let sum = 0;
      for (let ch = 0; ch < originalChannels; ch++) {
        const idx = (i + ch) * 2;
        // **FIX: Clamp index to buffer bounds before reading**
        if (idx + 1 < pcm.length) {
          sum += pcm.readInt16LE(idx);
        }
      }
      const avg = Math.round(sum / originalChannels);
      const outIdx = (i / originalChannels) * 2;
      if (outIdx + 1 <= monoBuffer.length) {
        monoBuffer.writeInt16LE(Math.max(-32768, Math.min(32767, avg)), outIdx);
      }
    }

    return monoBuffer;
  }

  async transcribePcm(
    pcm: Buffer,
    sampleRate: number,
    opts?: { guildId?: string }
  ): Promise<{ text: string; confidence?: number; meta?: SttTranscriptionMeta }> {
    // Task 3.5: Retry once on transient errors (429/5xx/network)
    let lastError: any;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        // Downmix stereo to mono for better STT clarity
        // Discord sends stereo, but speech models are often clearer with mono
        const monoPcm = this.downmixToMono(pcm, 2);

        // Convert PCM to WAV (mono, 16-bit)
        const wavBuffer = pcmToWav(monoPcm, sampleRate, 1);

        // Wrap WAV buffer as proper File object for OpenAI API
        const file = await toFile(wavBuffer, "utterance.wav", { type: "audio/wav" });

        const client = getOpenAIClient();

        // Build transcription request with language + vocab hints
        const transcribeRequest: any = {
          file,
          model: this.model,
          language: this.language,
        };

        // Persona-aware Whisper prompt:
        //   - voice_rei: use the richer cfg.voiceRei.sttPrompt (defaults to a
        //     sentence-style hint that anchors "Rei" against Whisper's
        //     "Ray" bias). Merge with any guild override / env STT_PROMPT.
        //   - any other persona: prepend the persona's displayName to the
        //     existing STT prompt so the bot's own name transcribes robustly.
        const baseSttPrompt = getGuildSttPrompt(opts?.guildId) ?? cfg.stt.prompt ?? null;
        const activePersona = getActivePersonaForStt(opts?.guildId);
        let effectivePrompt: string | null = baseSttPrompt;
        let promptSource: "voice_rei" | "persona" | "base" | "none" = baseSttPrompt ? "base" : "none";
        if (activePersona?.id === "voice_rei") {
          // Prefer the rei-card's sample_lines (Rei's actual voice — strongest
          // bias against "Ray"). Fall back to the configured static prompt.
          const sampleLines = getVoiceReiSampleLines();
          const reiHint = sampleLines && sampleLines.length > 0
            ? sampleLines.join(" ")
            : cfg.voiceRei.sttPrompt;
          if (reiHint && reiHint.trim().length > 0) {
            effectivePrompt = baseSttPrompt
              ? `${reiHint} ${baseSttPrompt}`
              : reiHint;
            promptSource = "voice_rei";
          }
        } else if (activePersona?.displayName) {
          effectivePrompt = buildSttPromptFromNames(
            [activePersona.displayName],
            parsePromptNames(baseSttPrompt)
          );
          promptSource = "persona";
        }

        // Add prompt if configured (guides vocabulary/style)
        if (effectivePrompt) {
          transcribeRequest.prompt = effectivePrompt;
        }

        if (cfg.voice.debug) {
          const previewLen = 80;
          const preview = effectivePrompt
            ? effectivePrompt.length > previewLen
              ? `${effectivePrompt.slice(0, previewLen)}...`
              : effectivePrompt
            : "(none)";
          sttLog.debug(
            `STT prompt source=${promptSource} persona=${activePersona?.id ?? "(none)"} preview="${preview.replace(/\n/g, " ")}"`
          );
        }

        const response = await client.audio.transcriptions.create(transcribeRequest);

        // Extract and clean text
        let text = response.text?.trim() ?? "";

        // Filter out the prompt if it was returned verbatim by Whisper
        // (known issue: Whisper sometimes hallucinates the prompt on ambiguous audio)
        if (effectivePrompt && text === effectivePrompt) {
          sttLog.warn(
            `Whisper returned the prompt verbatim; filtering out (likely hallucination on ambiguous audio)`
          );
          text = "";
        }

        const responseWithMeta = response as {
          no_speech_prob?: number;
          avg_logprob?: number;
        };
        const meta: SttTranscriptionMeta = {};
        if (typeof responseWithMeta.no_speech_prob === "number") {
          meta.noSpeechProb = responseWithMeta.no_speech_prob;
        }
        if (typeof responseWithMeta.avg_logprob === "number") {
          meta.avgLogprob = responseWithMeta.avg_logprob;
        }

        return {
          text,
          // OpenAI transcription API doesn't return confidence scores
          confidence: undefined,
          meta: Object.keys(meta).length > 0 ? meta : undefined,
        };
      } catch (err: any) {
        lastError = err;
        const message = err.message ?? err.toString();
        const status = err.status ?? "unknown";

        if (!isRetryableError(err) || attempt === 1) {
          // Non-retryable error or second attempt failed; log and re-throw
          sttLog.error(
            `OpenAI transcription failed (attempt ${attempt + 1}, ${status}): ${message}`
          );
          throw new MeepoError("ERR_STT_FAILED", {
            message: `STT transcription failed: ${message}`,
            cause: err,
            metadata: {
              status,
              attempt: attempt + 1,
              model: this.model,
            },
          });
        }

        // Transient error on first attempt; retry after backoff
        const backoffMs = 250 + Math.random() * 250; // 250-500ms jitter
        sttLog.warn(
          `Transient error (${status}), retrying in ${backoffMs.toFixed(0)}ms: ${message}`
        );
        await sleep(backoffMs);
      }
    }

    // Shouldn't reach here, but just in case
    throw new MeepoError("ERR_STT_FAILED", {
      message: "STT transcription failed: unknown error",
      cause: lastError,
      metadata: {
        model: this.model,
      },
    });
  }
}
