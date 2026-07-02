/**
 * TTS Provider Interface (Phase 4 Task 4.1)
 *
 * Pluggable interface for text-to-speech synthesis.
 * Mirrors STT architecture: lazy-loaded, cached singleton, info display.
 *
 * Audio Strategy (chosen at 4.1):
 * - Option A (Preferred): OpenAI TTS → WAV/PCM 48k mono → Discord voice
 * - Option B (Fallback): OpenAI TTS → MP3 → prism-media decode → PCM → Discord
 *
 * Will confirm actual OpenAI endpoint behavior in Task 4.2.
 */

export interface TtsSynthesizeOptions {
  /**
   * Per-call voice override. When omitted the provider uses its configured default.
   * Used by Voice-Rei to swap to a warmer voice without mutating global config.
   */
  voice?: string;
}

/**
 * Per-character timing emitted by `synthesizeWithTimestamps`.
 * Times are in MILLISECONDS from audio start (the underlying ElevenLabs API
 * returns seconds; the provider is responsible for the unit conversion).
 *
 * Used by Tier 2 lipsync (voice-rei-lipsync-amplitude-and-viseme Phase 3).
 */
export interface TtsCharacterAlignment {
  char: string;
  startMs: number;
  endMs: number;
}

export interface TtsSynthesizeWithTimestampsResult {
  audio: Buffer;
  alignment: TtsCharacterAlignment[];
}

export interface TtsProvider {
  /**
   * Synthesize text to audio.
   * @param text Text to speak
   * @param opts Per-call options (e.g. voice override for Voice-Rei)
   * @returns Audio buffer (WAV, PCM, or MP3 depending on provider)
   */
  synthesize(text: string, opts?: TtsSynthesizeOptions): Promise<Buffer>;

  /**
   * Optional: synthesize text and return per-character alignment alongside
   * audio. Used by Tier 2 viseme lipsync. Providers that don't expose
   * alignment (OpenAI TTS today) MAY omit this method; callers must
   * duck-type with `typeof provider.synthesizeWithTimestamps === 'function'`.
   */
  synthesizeWithTimestamps?(
    text: string,
    opts?: TtsSynthesizeOptions
  ): Promise<TtsSynthesizeWithTimestampsResult>;
}

import { cfg } from "../../config/env.js";

/**
 * Get provider info for user-facing messages.
 */
export function getTtsProviderInfo(): { name: string; description: string } {
  const provider = cfg.tts.provider;

  switch (provider) {
    case "noop":
      return { name: "noop", description: "text-to-speech disabled" };
    case "openai": {
      const model = cfg.tts.model;
      const voice = cfg.tts.voice;
      return {
        name: "openai",
        description: `OpenAI TTS (${model}, voice: ${voice})`,
      };
    }
    default:
      return { name: provider, description: "unknown TTS provider (using noop)" };
  }
}

/**
 * Get the configured TTS provider based on environment.
 * TTS_PROVIDER env var: "noop" | "openai"
 *
 * Providers are lazy-loaded and cached (single instance per bot lifetime).
 */

let providerPromise: Promise<TtsProvider> | null = null;

export async function getTtsProvider(): Promise<TtsProvider> {
  // Return cached promise if already initialized
  if (providerPromise) return providerPromise;

  const provider = cfg.tts.provider;

  // Create the promise and cache it
  providerPromise = (async () => {
    switch (provider) {
      case "openai": {
        // Lazy-load OpenAI provider to avoid importing SDK if not used
        const { OpenAiTtsProvider } = await import("./openai.js");
        return new OpenAiTtsProvider();
      }

      case "noop":
      default:
        if (provider !== "noop") {
          console.warn(
            `[TTS] Unknown provider "${provider}", falling back to noop`
          );
        }
        const { NoopTtsProvider } = await import("./noop.js");
        return new NoopTtsProvider();
    }
  })();

  return providerPromise;
}
