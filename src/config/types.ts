export type LogLevel = "error" | "warn" | "info" | "debug" | "trace";
export type LogFormat = "pretty" | "json";

export type GuildSttProvider = "whisper" | "deepgram";
export type SttProvider = GuildSttProvider | "noop" | "debug";
export type LlmProvider = "openai" | "openai-codex" | "anthropic" | "google";
export type TtsProvider = "openai" | "noop";
export type BargeInMode = "immediate" | "micro_confirm";
export type EnvPolicyMode = "development-dotenv" | "production-host" | "test-hermetic";
export type EnvPolicyConsumer = "runtime" | "web";

export type MeepoMode = "canon" | "ambient" | "lab" | "dormant";

export type OverlayExtraToken = {
  id: string;
  label: string;
  img?: string;
};

export interface EnvPolicySecretDiagnostic {
  present: boolean;
  fingerprint?: string;
  suffix?: string;
}

export interface EnvPolicySnapshot {
  mode: EnvPolicyMode;
  consumer: EnvPolicyConsumer;
  detectedFiles: string[];
  loadedFiles: string[];
  ignoredFiles: string[];
  forbiddenFiles: string[];
  secretState: Record<string, EnvPolicySecretDiagnostic>;
}

export interface Config {
  mode: MeepoMode;
  envPolicy: EnvPolicySnapshot;

  discord: {
    token: string;
    dmRoleId?: string;
    clientId?: string;
    guildId?: string;
    botPrefix: string;
  };

  openai: {
    apiKey?: string;
  };

  deepgram: {
    apiKey?: string;
  };

  anthropic: {
    apiKey?: string;
  };

  google: {
    apiKey?: string;
  };

  db: {
    path: string;
    filename: string;
  };

  data: {
    root: string;
    campaignsDir: string;
  };

  session: {
    autoSleepMs: number; // 0 disables
    announcementChannelId?: string;
    meecapMode: string;
  };

  llm: {
    enabled: boolean;
    provider: LlmProvider;
    openaiModel: string;
    openaiCodexModel: string;
    openaiCodexAuthFile?: string;
    anthropicModel: string;
    googleModel: string;
    temperature: number;
    maxTokens: number;
    voiceContextMs: number;
  };

  overlay: {
    port: number;
    voiceChannelId?: string;
    homeVoiceChannelId?: string;
    extraTokens: OverlayExtraToken[];
  };

  voice: {
    chunkSizeMs: number;
    silenceThresholdDb: number;
    endSilenceMs: number;
    replyCooldownMs: number;
    interruptActiveMs: number;
    ignoreBotSpeakers: boolean;
    hushDefault: boolean;
    bargeInMode: BargeInMode;
    microConfirmMs: number;
    microConfirmFrames: number;
    debug: boolean;
  };

  stt: {
    provider: SttProvider;
    saveAudio: boolean;
    model: string;
    deepgramModel: string;
    language: string;
    prompt?: string;
    minAudioMs: number;
    minActiveRatio: number;
    noSpeechProbMax: number;
  };

  tts: {
    provider: TtsProvider;
    enabled: boolean;
    chunkSizeChars: number;
    model: string;
    voice: string;
  };

  // Streamer-Rei (formerly Voice-Rei) runtime surface — gated by voiceRei.enabled
  // (STREAMER_REI_ENABLED, legacy alias VOICE_REI_ENABLED).
  // Plan: docs/week_7/05_09_2026/PLANS/voice-rei-internal-monologue-bridge/
  voiceRei: {
    enabled: boolean;
    /** Root directory of the Streamer-Rei runtime surface (flat layout); used to derive card/log/VMC paths. */
    roomDir: string;
    cardPath: string;
    logDir: string;
    speakingStateFile: string;
    /** NDJSON ingress file appended-to by substrate-Rei's egress tool; meepo-bot file-watches and surfaces text fields as latent self-context. */
    innerThoughtsPath: string;
    ttsVoice: string;
    /** Per-persona TTS routing. Default "openai" preserves current behavior. */
    ttsProvider: "openai" | "elevenlabs";
    /** Used when ttsProvider === "elevenlabs". Maps to an ElevenLabs voice_id. */
    elevenlabsVoiceId: string;
    /**
     * Whisper STT prompt used when voice_rei is the active persona. Whisper
     * biases toward "Ray" over "Rei" by default in English transcripts; a richer
     * sentence-style prompt is more effective than a single name. Override via
     * STREAMER_REI_STT_PROMPT (legacy alias: VOICE_REI_STT_PROMPT).
     */
    sttPrompt: string;
  };

  // ElevenLabs TTS — used by Voice-Rei when voiceRei.ttsProvider === "elevenlabs".
  // Not used elsewhere (Meepo TTS stays on OpenAI). API key is required at the
  // synthesize call; missing key yields a clear runtime error.
  elevenlabs: {
    apiKey: string;
    modelId: string;
    stability: number;
    similarityBoost: number;
    style: number;
    useSpeakerBoost: boolean;
  };

  audioFx: {
    enabled: boolean;
    pitch: number;
    reverb: {
      enabled: boolean;
      wet: number;
      roomMs: number;
      damping: number;
      delayMs: number;
      decay: number;
    };
    ffmpegPath?: string;
  };

  features: {
    memoryEnabled: boolean;
    goldMemoryEnabled: boolean;
    contextMiniFirst: boolean;
    contextInlineActionsDev: boolean;
    contextWorkerEnabled: boolean;
  };

  meepoContextActions: {
    pollMs: number;
    maxActionsPerTick: number;
    maxTotalRuntimeMs: number;
    leaseTtlMs: number;
    maxAttempts: number;
    retryBaseMs: number;
  };

  meepoActionLogging: {
    enabled: boolean;
    includePromptBodies: boolean;
  };

  access: {
    devUserIds: string[];
    dmUserIds: string[];
  };

  logging: {
    level: LogLevel;
    scopes?: string[]; // empty/undefined => all
    format: LogFormat;
    debugLatch: boolean;
  };
}
