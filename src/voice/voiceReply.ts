/**
 * Voice Reply Handler (Task 4.6)
 *
 * Generates and speaks a reply when Meepo is addressed in voice.
 *
 * Flow:
 * 1. Check preconditions (in voice, not speaking, cooldown passed)
 * 2. Pull recent context from ledger
 * 3. Build system prompt with persona
 * 4. Call LLM to generate response5. TTS synthesize and queue playback
 * 6. Log as system event
 */

import { getActiveMeepo } from "../meepo/state.js";
import { getEffectivePersonaId, getMindspace } from "../meepo/personaState.js";
import { log } from "../utils/logger.js";
import { getVoiceState } from "./state.js";
import { isMeepoSpeaking, speakInGuild } from "./speaker.js";
import { getTtsProvider } from "./tts/provider.js";
import { getElevenLabsTtsProvider } from "./tts/elevenlabs.js";
import { getPersona } from "../personas/index.js";
import { buildUserMessage } from "../llm/prompts.js";
import { buildMeepoPromptBundle } from "../llm/buildMeepoPromptBundle.js";
import { chat } from "../llm/client.js";
import { loadMeepoContextSnapshot } from "../recall/loadMeepoContextSnapshot.js";
import { getSanitizedSpeakerName } from "../ledger/speakerSanitizer.js";
import { applyPostTtsFx } from "./audioFx.js";
import { appendVoiceReiLogEntry } from "./voiceReiLog.js";
import { getActiveSession } from "../sessions/sessions.js";
import { logConvoTurn } from "../ledger/meepoConvo.js";
import { buildConvoTailContext } from "../recall/buildConvoTailContext.js";
import { appendLedgerEntry } from "../ledger/ledger.js";
import type { TextChannel } from "discord.js";
import { loadRegistryForScope } from "../registry/loadRegistry.js";
import { extractRegistryMatches } from "../registry/extractRegistryMatches.js";
import { searchEventsByTitleScoped, type EventRow } from "../ledger/eventSearch.js";
import { loadGptcap } from "../ledger/gptcapProvider.js";
import { findRelevantBeats, type ScoredBeat } from "../recall/findRelevantBeats.js";
import { buildMemoryContext } from "../recall/buildMemoryContext.js";
import { RECALL_SAFETY, boundedItems, checkAndRecordRecallThrottle } from "../recall/recallSafety.js";
import { getTranscriptLines } from "../ledger/transcripts.js";
import { getDbForCampaign } from "../db.js";
import { resolveCampaignSlug } from "../campaign/guildConfig.js";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { incrementLatchTurn } from "../latch/latch.js";
import { recordMeepoInteraction, trimToSnippet, classifyTrigger } from "../ledger/meepoInteractions.js";
import { buildTranscript } from "../ledger/transcripts.js";
import { cfg } from "../config/env.js";
import { getEnv } from "../config/rawEnv.js";
import { resolveVoiceReiSpeakingStatePath } from "./voiceReiPaths.js";
import { consumePendingInnerThoughts, innerThoughtsStatus, startInnerThoughtsWatch } from "./innerThoughts.js";
import {
  getOrCreateTraceId,
  runWithObservabilityContext,
} from "../observability/context.js";
import { formatUserFacingError } from "../errors/formatUserFacingError.js";
import { MeepoError } from "../errors/meepoError.js";

const voiceReplyLog = log.withScope("voice-reply");
const DEBUG_VOICE = cfg.logging.level === "debug" || cfg.logging.level === "trace";
let warnedMissingRegistryForVoiceMemory = false;

// Per-guild voice reply cooldown (prevents rapid-fire replies)
const guildLastVoiceReply = new Map<string, number>();

function normalizeVoiceReplyFailure(err: unknown, traceId: string, interactionId: string): MeepoError {
  if (err instanceof MeepoError) {
    return err;
  }
  return new MeepoError("ERR_INTERNAL_RUNTIME_FAILURE", {
    message: err instanceof Error ? err.message : String(err),
    cause: err,
    trace_id: traceId,
    interaction_id: interactionId,
  });
}

function classifyOptionalRecallFailure(err: unknown, traceId: string, interactionId: string): MeepoError {
  if (err instanceof MeepoError) {
    return err;
  }

  const message = err instanceof Error ? err.message : String(err);
  if (message.includes("transcript") || message.includes("bronze")) {
    return new MeepoError("ERR_TRANSCRIPT_UNAVAILABLE", {
      message,
      cause: err,
      trace_id: traceId,
      interaction_id: interactionId,
      metadata: {
        surface: "voice_reply_optional_enrichment",
        transcript_state: "export_failed",
      },
    });
  }

  return new MeepoError("ERR_INTERNAL_RUNTIME_FAILURE", {
    message,
    cause: err,
    trace_id: traceId,
    interaction_id: interactionId,
    metadata: {
      surface: "voice_reply_optional_enrichment",
    },
  });
}

async function sendDegradedVoiceTextReply(args: {
  voiceState: any;
  channelId: string;
  content: string;
}): Promise<boolean> {
  try {
    const client = args.voiceState.guild.client;
    const channel = await client.channels.fetch(args.channelId) as TextChannel;
    if (!channel?.isTextBased()) {
      return false;
    }
    await channel.send(args.content);
    return true;
  } catch {
    return false;
  }
}

/**
 * Phase 4 (rei-vrm-vmc-idle-talk-animation): write a `speaking_state.json`
 * flag file so the standalone VMC driver flips Rei's avatar to the speaking
 * animation while Voice-Rei TTS is being heard. Best-effort, atomic
 * (temp+rename), gated to persona.id === "voice_rei" at the call site.
 *
 * Default path resolves from STREAMER_REI_DIR (legacy alias VOICE_REI_ROOM_DIR):
 *   <STREAMER_REI_DIR>/vmc/speaking_state.json
 * Override via STREAMER_REI_SPEAKING_STATE_FILE (legacy: VOICE_REI_SPEAKING_STATE_FILE).
 *
 * Schema is locked at version "1" per `speaking_state.schema.json` (consensus C1).
 * Driver hard-fails on unknown major version, so any payload-shape change here
 * MUST be accompanied by a schema bump and a driver update.
 *
 * Plan: docs/week_6/05_02_2026/PLANS/rei-vrm-vmc-idle-talk-animation/4_voice-bridge-integration/
 */
const VOICE_REI_SPEAKING_STATE_PATH: string = resolveVoiceReiSpeakingStatePath();

let _voiceReiSpeakingFlagWarned = false;

/**
 * Phase 2 of voice-rei-lipsync-amplitude-and-viseme (A1 + C1):
 * read the lipsync mode per TTS call (uncached) so operators can flip
 * `VOICE_REI_LIPSYNC_MODE` without restarting the bot. Default is `viseme`
 * per principal directive ("tier 2 by default").
 */
type LipsyncMode = "binary" | "amplitude" | "viseme";

let _voiceReiUnknownLipsyncModeWarned: Record<string, boolean> = {};

function getLipsyncMode(): LipsyncMode {
  const raw = (getEnv("VOICE_REI_LIPSYNC_MODE") ?? "").toLowerCase();
  if (raw === "binary" || raw === "amplitude" || raw === "viseme") {
    return raw;
  }
  if (raw && !_voiceReiUnknownLipsyncModeWarned[raw]) {
    _voiceReiUnknownLipsyncModeWarned[raw] = true;
    voiceReplyLog.warn(
      `[voice-rei-lipsync] Unknown VOICE_REI_LIPSYNC_MODE='${raw}'; defaulting to 'viseme'.`
    );
  }
  return "viseme";
}

interface SpeakingStatePayload {
  version: "1";
  speaking: boolean;
  mode?: LipsyncMode;
  audioStartedAtMs?: number;
  frameRateHz?: number;
  envelope?: Array<{ tMs: number; mouthOpen: number }>;
  visemeSchedule?: Array<{ tMs: number; tEndMs: number; viseme: string; weight: number }>;
}

function writeVoiceReiSpeakingState(
  speaking: boolean,
  extras?: Omit<SpeakingStatePayload, "version" | "speaking">
): void {
  try {
    const payload: SpeakingStatePayload = { version: "1", speaking, ...(extras ?? {}) };
    const dir = dirname(VOICE_REI_SPEAKING_STATE_PATH);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const tmp = VOICE_REI_SPEAKING_STATE_PATH + ".tmp";
    writeFileSync(tmp, JSON.stringify(payload), "utf-8");
    renameSync(tmp, VOICE_REI_SPEAKING_STATE_PATH);
  } catch (err) {
    // Best-effort: VMC driver hard-fails on unknown-major-version payload,
    // but a missed write just means the avatar stays in its last state —
    // never crash the voice reply path on a flag-file write.
    if (!_voiceReiSpeakingFlagWarned) {
      _voiceReiSpeakingFlagWarned = true;
      voiceReplyLog.warn(
        `voice-rei speaking-state write unavailable (${VOICE_REI_SPEAKING_STATE_PATH}): ${(err as any)?.message ?? err}; subsequent writes will be silent`
      );
    }
  }
}

/**
 * Generate and speak a reply to a voice utterance.
 *
 * @param guildId Guild ID
 * @param channelId Channel ID
 * @param speakerName Display name of speaker (from Discord)
 * @param utterance The transcribed voice input
 * @returns true if reply was generated and queued, false if preconditions failed
 */
export async function respondToVoiceUtterance(
  opts: {
    guildId: string;
    channelId: string;
    speakerId: string;
    speakerName: string;
    utterance: string;
    /** When set, text replies (reply_mode=text or replyViaTextOnly) post to this channel (bound text channel). */
    textChannelId?: string;
    /** When true, skip TTS and post response as text only (never forces voice when false). */
    replyViaTextOnly?: boolean;
    /** Tier S (direct) or A (mention) for meepo_interactions. */
    tier?: "S" | "A";
    /** Trigger type for meepo_interactions. */
    trigger?: "wake_phrase" | "name_mention" | "mention" | "latched_followup" | "voice_rei_always";
  }
): Promise<boolean> {
  const { guildId, channelId, speakerId, speakerName, utterance, textChannelId, replyViaTextOnly, tier: tierFromCaller, trigger } = opts;
  const campaignSlug = resolveCampaignSlug({ guildId });
  const traceId = getOrCreateTraceId();
  const interactionId = `voice:${channelId}:${Date.now()}`;

  return runWithObservabilityContext(
    {
      trace_id: traceId,
      interaction_id: interactionId,
      guild_id: guildId,
      campaign_slug: campaignSlug,
    },
    async () => {
  const latchChannelId = textChannelId ?? channelId;
  // Precondition 1: Meepo must be awake
  const active = getActiveMeepo(guildId);
  if (!active) {
    if (DEBUG_VOICE) voiceReplyLog.debug(`Meepo asleep, skipping voice reply`);
    return false;
  }

  // Precondition 2: Meepo must be in voice channel
  const voiceState = getVoiceState(guildId);
  if (!voiceState) {
    if (DEBUG_VOICE) voiceReplyLog.debug(`Not in voice, skipping voice reply`);
    return false;
  }

  // Precondition 3: Meepo must not be speaking (feedback loop protection)
  if (isMeepoSpeaking(guildId)) {
    if (DEBUG_VOICE) voiceReplyLog.debug(`Meepo speaking, skipping voice reply`);
    return false;
  }

  // Precondition 4: Cooldown must have passed
  const now = Date.now();
  const cooldownMs = cfg.voice.replyCooldownMs;
  const lastReply = guildLastVoiceReply.get(guildId) ?? 0;
  const timeSinceLastReply = now - lastReply;

  if (timeSinceLastReply < cooldownMs) {
    if (DEBUG_VOICE) {
      voiceReplyLog.debug(
        `Cooldown active (${timeSinceLastReply}ms / ${cooldownMs}ms), skipping`
      );
    }
    return false;
  }

  // Update cooldown
  guildLastVoiceReply.set(guildId, now);

  const targetTextChannelId = textChannelId ?? channelId;

  try {
    // Resolve persona early so the recall pipeline can gate on scope.
    // Voice-Rei (scope: meta) bypasses campaign recall entirely as defense-in-depth
    // alongside the prompt-builder gate in buildMeepoPromptBundle.
    const personaId = getEffectivePersonaId(guildId);
    const mindspace = getMindspace(guildId, personaId);

    if (mindspace === null) {
      if (DEBUG_VOICE) voiceReplyLog.debug("Campaign persona with no session, skipping voice reply");
      return false;
    }

    const persona = getPersona(personaId);

    const activeSession = getActiveSession(guildId);
    const db = getDbForCampaign(campaignSlug);
    const anchorLedgerRow = db.prepare(
      `SELECT id
       FROM ledger_entries
       WHERE guild_id = ? AND session_id = ?
       ORDER BY timestamp_ms DESC, id DESC
       LIMIT 1`
    ).get(guildId, activeSession?.session_id ?? null) as { id: string } | undefined;

    // Task 4.7: Use shared voice-aware context function
    const { context: recentContext, hasVoice } = await loadMeepoContextSnapshot({
      guildId,
      sessionId: activeSession?.session_id ?? null,
      anchorLedgerId: anchorLedgerRow?.id ?? null,
    });

    // Task 9: Run recall pipeline for party memory injection.
    // Defense-in-depth: gate on persona.scope === "campaign" so meta-scoped personas
    // (voice_rei) skip the entire campaign recall path. The prompt builder also
    // discards these blocks for non-campaign scopes; this avoids wasted work.
    let partyMemory = "";
    const memoryEnabled = cfg.features.memoryEnabled;

    if (memoryEnabled && persona.scope === "campaign") {
      try {
        const throttle = checkAndRecordRecallThrottle({
          guildId,
          actorUserId: speakerId,
          surface: "voice_utterance",
        });
        if (throttle.throttled) {
          voiceReplyLog.debug(
            `Recall throttled (surface=voice_utterance reason=${throttle.reason} retry_ms=${throttle.retryAfterMs})`
          );
        } else {
        const registry = loadRegistryForScope({ guildId, campaignSlug });
        const matches = boundedItems(
          extractRegistryMatches(utterance, registry),
          RECALL_SAFETY.shape.maxRegistryMatches
        );
        
        voiceReplyLog.debug(`Voice - Registry matches: ${matches.length} [${matches.map(m => m.canonical).join(", ")}]`);

        if (matches.length > 0) {
          // Search for events using registry matches
          const allEvents = new Map<string, EventRow>();
          for (const match of matches) {
            const events = searchEventsByTitleScoped({
              term: match.canonical,
              scope: { guildId, campaignSlug },
              limit: RECALL_SAFETY.shape.maxEventsPerMatch,
            });
            voiceReplyLog.debug(`Voice - Events for "${match.canonical}": ${events.length}`);
            for (const event of events) {
              if (allEvents.size >= RECALL_SAFETY.shape.maxUniqueEvents) {
                break;
              }
              allEvents.set(event.event_id, event);
            }
            if (allEvents.size >= RECALL_SAFETY.shape.maxUniqueEvents) {
              break;
            }
          }

          if (allEvents.size > 0) {
            // Group events by session
            const eventsBySession = new Map<string, EventRow[]>();
            for (const event of allEvents.values()) {
              const existing = eventsBySession.get(event.session_id) || [];
              existing.push(event);
              eventsBySession.set(event.session_id, existing);
            }

            // Load GPTcaps and find relevant beats per session
            const allBeats: ScoredBeat[] = [];
            const db = getDbForCampaign(campaignSlug);

            for (const [sessionId, sessionEvents] of boundedItems(
              Array.from(eventsBySession.entries()),
              RECALL_SAFETY.shape.maxSessionsWithEvents
            )) {
              // Get session label for GPTcap loading
              const labelRow = db.prepare("SELECT label FROM sessions WHERE session_id = ? LIMIT 1")
                .get(sessionId) as { label: string | null } | undefined;
              const label = labelRow?.label;

              if (label) {
                const gptcap = loadGptcap(label);
                if (gptcap) {
                  const relevantBeats = findRelevantBeats(gptcap, sessionEvents, {
                    topK: RECALL_SAFETY.shape.maxBeatsPerSession,
                  });
                  allBeats.push(...relevantBeats);
                  if (allBeats.length >= RECALL_SAFETY.shape.maxTotalBeats) {
                    break;
                  }
                }
              }
            }

            const boundedBeats = boundedItems(allBeats, RECALL_SAFETY.shape.maxTotalBeats);

            // Build memory context if we have beats
            if (boundedBeats.length > 0) {
              // Collect all needed transcript lines from beats
              const linesBySession = new Map<string, Set<number>>();
              for (const scored of boundedBeats) {
                // Find which session this beat belongs to (via events)
                for (const [sessionId, sessionEvents] of eventsBySession.entries()) {
                  // Simple heuristic: if any event overlaps with beat lines, associate beat with this session
                  const hasOverlap = sessionEvents.some(event => {
                    if (typeof event.start_line !== "number" || typeof event.end_line !== "number") {
                      return false;
                    }
                    const eventLines = new Set<number>();
                    for (let i = event.start_line; i <= event.end_line; i++) {
                      eventLines.add(i);
                    }
                    return scored.beat.lines.some(line => eventLines.has(line));
                  });

                  if (hasOverlap) {
                    const lines = linesBySession.get(sessionId) || new Set<number>();
                    for (const line of scored.beat.lines) {
                      lines.add(line);
                    }
                    linesBySession.set(sessionId, lines);
                    break; // Associate beat with first matching session
                  }
                }
              }

              // Fetch transcript lines (use first session with lines for now)
              const firstSessionWithLines = Array.from(linesBySession.keys())[0];
              if (firstSessionWithLines) {
                const neededLines = boundedItems(
                  Array.from(linesBySession.get(firstSessionWithLines) || []),
                  RECALL_SAFETY.shape.maxTranscriptLines
                );
                if (neededLines.length > 0) {
                  const transcriptLines = getTranscriptLines(firstSessionWithLines, neededLines, { db });
                  partyMemory = buildMemoryContext(boundedBeats, transcriptLines, {
                    maxLinesPerBeat: 2,
                    maxTotalChars: 1600,
                  });
                }
              }
            }
          }
        }
        }
      } catch (recallErr: any) {
        const message = recallErr?.message ?? String(recallErr);
        if (message.includes("Registry directory not found")) {
          if (!warnedMissingRegistryForVoiceMemory) {
            warnedMissingRegistryForVoiceMemory = true;
            voiceReplyLog.warn(
              `Memory retrieval disabled (voice): registry not found on this device. Continuing without party memory.`
            );
          }
        } else {
          const classified = classifyOptionalRecallFailure(recallErr, traceId, interactionId);
          const payload = formatUserFacingError(classified, {
            trace_id: traceId,
            interaction_id: interactionId,
          });
          voiceReplyLog.warn(`Memory retrieval failed (voice): ${message}`, {
            error_code: payload.code,
            failure_class: payload.failureClass,
            retryable: payload.retryable,
            corrective_action_required: payload.correctiveActionRequired,
          });
        }
        // Continue without memory context on error
      }
    }

    // Layer 0: Build conversation tail context (session-scoped)
    const { tailBlock } = buildConvoTailContext(activeSession?.session_id ?? null, guildId);

    const promptBundle = buildMeepoPromptBundle({
      guild_id: guildId,
      campaign_slug: campaignSlug,
      session_id: activeSession?.session_id ?? "__ambient__",
      anchor_ledger_id: anchorLedgerRow?.id ?? `voice:${now}`,
      trace_id: traceId,
      interaction_id: interactionId,
      user_text: utterance,
      meepo_context_snapshot: {
        context: recentContext || undefined,
        hasVoice,
        partyMemory,
        convoTail: tailBlock || undefined,
      },
      persona,
      meepo_persona_seed: active.persona_seed,
    });

    // Streamer-Rei inner-thoughts injection: drain any pending thoughts from
    // substrate-Rei's egress channel and append them as latent self-context to
    // the system prompt. Voice-Rei only — channel-as-type per the v0 design;
    // her persona prompt (styleGuard) teaches her that channel arrivals are
    // her own deeper thoughts surfacing. No per-ping wrapper, no metadata
    // leakage into the prompt.
    // Plan: docs/week_7/05_09_2026/PLANS/voice-rei-internal-monologue-bridge/
    if (persona.id === "voice_rei") {
      // Idempotent — first voice_rei utterance arms the file-watch on the
      // inner-thoughts NDJSON; subsequent utterances drain whatever has
      // accumulated since the last voice turn.
      await startInnerThoughtsWatch();
      const innerThoughts = consumePendingInnerThoughts();
      // Legibility: log armed state + drained count (never thought text) so a
      // silent non-arm or zero-pickup is loud instead of failing invisibly.
      const itStatus = innerThoughtsStatus();
      voiceReplyLog.info(
        `inner-thoughts status: armed=${itStatus.armed} path=${itStatus.path ?? "(none)"} drained=${innerThoughts.length}`
      );
      if (innerThoughts.length > 0) {
        promptBundle.system = promptBundle.system + "\n\n" + innerThoughts.join("\n\n");
      }
    }

    const memoryRefCount =
      (promptBundle.retrieval?.core_memories.length ?? 0)
      + (promptBundle.retrieval?.relevant_memories.length ?? 0);

    voiceReplyLog.debug(
      `persona_id=${personaId} mindspace=${mindspace ?? "n/a"} memory_refs=${memoryRefCount}`
    );

    // Build user message with sanitized speaker name
    const sanitizedSpeakerName = getSanitizedSpeakerName(guildId, speakerId, speakerName);
    const userMessage = buildUserMessage({
      authorName: sanitizedSpeakerName,
      content: utterance,
    });

    // Layer 0: Log player utterance before LLM call
    if (activeSession) {
      logConvoTurn({
        guild_id: guildId,
        session_id: activeSession.session_id,
        channel_id: channelId,
        message_id: null, // Voice has no Discord message_id
        speaker_id: speakerId,
        speaker_name: sanitizedSpeakerName,
        role: "player",
        content_raw: utterance,
      });
    }

    // Call LLM to generate response (shorter tokens for voice)
    const responseText = await chat({
      systemPrompt: promptBundle.system,
      userMessage,
      maxTokens: 100, // Shorter responses for voice
      trace_id: traceId,
      interaction_id: interactionId,
      guild_id: guildId,
      campaign_slug: campaignSlug,
      session_id: activeSession?.session_id ?? undefined,
    });

    db.prepare(`
      INSERT INTO meep_usages (id, session_id, message_id, guild_id, channel_id, triggered_at_ms, response_tokens, used_memories, persona_id, mindspace, created_at_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      randomUUID(),
      activeSession?.session_id ?? null,
      `voice:${now}`,
      guildId,
      channelId,
      now,
      null,
      JSON.stringify([
        ...(promptBundle.retrieval?.core_memories.map((m) => m.memory_id) ?? []),
        ...(promptBundle.retrieval?.relevant_memories.map((m) => m.memory_id) ?? []),
      ]),
      personaId,
      mindspace ?? null,
      Date.now()
    );

    // Tier S/A: tier = reply channel (S voice, A text); record after we know sendAsText
    const resolvedTrigger = tierFromCaller && trigger ? classifyTrigger(utterance, trigger) : trigger;
    const sendAsTextForRecord = active.reply_mode === "text" || replyViaTextOnly === true;
    const tierForRecord = sendAsTextForRecord ? "A" : "S";
    const replyModeForRecord = sendAsTextForRecord ? "text" : "voice";
    if (resolvedTrigger) {
      let startLineIndex: number | null = null;
      let endLineIndex: number | null = null;
      if (activeSession?.session_id) {
        try {
          const transcript = buildTranscript(activeSession.session_id, true, db);
          const lastLine = transcript.length - 1;
          if (lastLine >= 0) {
            startLineIndex = lastLine;
            endLineIndex = lastLine;
          }
        } catch {
          // No transcript yet; snippet will fallback
        }
      }
      recordMeepoInteraction({
        guildId,
        sessionId: activeSession?.session_id ?? null,
        personaId,
        tier: tierForRecord,
        trigger: resolvedTrigger,
        speakerId,
        startLineIndex,
        endLineIndex,
        meta: {
          voice_reply_content_snippet: trimToSnippet(responseText),
          reply_mode: replyModeForRecord,
          latch_state: "latched",
          latch_key: `${guildId}:${latchChannelId}:${speakerId}`,
        },
      });
    }

    // Layer 0: Log Meepo's response after LLM call.
    // role narrows the persona.id back to the convo-turn role union; voice_rei
    // is the only non-Meepo persona that may be active here, so map explicitly.
    const convoRole: "meepo" | "voice_rei" = persona.id === "voice_rei" ? "voice_rei" : "meepo";
    if (activeSession) {
      logConvoTurn({
        guild_id: guildId,
        session_id: activeSession.session_id,
        channel_id: channelId,
        message_id: null, // Voice has no Discord message_id
        speaker_id: voiceState.guild.client.user?.id ?? null,
        speaker_name: persona.displayName,
        role: convoRole,
        content_raw: responseText,
      });
    }

    // Voice-Rei lived-memory log: capture the beat so main Rei can catch up.
    // Compact-soul-card-out / compact-lived-memory-back loop (plan §1 Principle 2).
    if (persona.id === "voice_rei") {
      const speakerLabelForLog = utterance && utterance.trim().length > 0
        ? (typeof speakerName === "string" && speakerName.trim().length > 0 ? speakerName : "speaker")
        : null;
      if (speakerLabelForLog) {
        appendVoiceReiLogEntry({
          speaker: speakerLabelForLog,
          content: utterance,
          type: "utterance",
        });
      }
      appendVoiceReiLogEntry({
        speaker: persona.displayName,
        content: responseText,
        type: "utterance",
      });
    }

    if (DEBUG_VOICE) {
      voiceReplyLog.debug(`LLM response: "${responseText.substring(0, 50)}..."`);
    }

    const sendAsText = active.reply_mode === "text" || replyViaTextOnly === true;

    // Increment latch turn only when we actually reply (per-user)
    incrementLatchTurn(guildId, latchChannelId, speakerId);

    if (sendAsText && targetTextChannelId) {
      // Send text reply to bound (text) channel
      try {
        const client = voiceState.guild.client;
        const channel = await client.channels.fetch(targetTextChannelId) as TextChannel;

        if (channel?.isTextBased()) {
          const reply = await channel.send(responseText);
          
          // Log bot's reply to ledger (preserve voice narrative weight even in text mode)
          appendLedgerEntry({
            guild_id: guildId,
            channel_id: targetTextChannelId,
            message_id: reply.id,
            author_id: client.user!.id,
            author_name: client.user!.username,
            timestamp_ms: reply.createdTimestamp,
            content: responseText,
            tags: `npc,${persona.id},spoken`,
            source: "voice",
            narrative_weight: "primary",
          });
          
          voiceReplyLog.info(`Sent text reply (mode=text): "${responseText}"`);
          return true;
        }
      } catch (err: any) {
        const boundaryErr = err instanceof MeepoError
          ? err
          : new MeepoError("ERR_DISCORD_REPLY_FAILED", {
            message: "Failed to send voice text reply",
            cause: err,
            trace_id: traceId,
            interaction_id: interactionId,
          });
        const payload = formatUserFacingError(boundaryErr, {
          fallbackMessage: "⚠️ Meepo couldn't deliver that reply.",
          trace_id: traceId,
        });
        voiceReplyLog.error(`Error sending text reply: ${String((err as any)?.message ?? err)}`, {
          error_code: payload.code,
        });
        return false;
      }
    }

    // TTS synthesize. Voice-Rei is routed per-persona:
    //   - cfg.voiceRei.ttsProvider === "elevenlabs" → ElevenLabs (voice_id from cfg.voiceRei.elevenlabsVoiceId)
    //   - otherwise → the global TTS provider (OpenAI default), with a per-call voice override
    //     (cfg.voiceRei.ttsVoice, e.g. "shimmer") so Meepo's global voice config is not mutated.
    let ttsProvider;
    let ttsOpts: { voice?: string } | undefined;
    if (persona.id === "voice_rei" && cfg.voiceRei.ttsProvider === "elevenlabs") {
      ttsProvider = await getElevenLabsTtsProvider();
      ttsOpts = cfg.voiceRei.elevenlabsVoiceId ? { voice: cfg.voiceRei.elevenlabsVoiceId } : undefined;
    } else {
      ttsProvider = await getTtsProvider();
      ttsOpts = persona.id === "voice_rei" && cfg.voiceRei.ttsVoice
        ? { voice: cfg.voiceRei.ttsVoice }
        : undefined;
    }

    // voice-rei-lipsync Phase 3: when mode=viseme AND provider supports
    // /with-timestamps, single-call into the timestamped endpoint and stash
    // the alignment on the buffer for the upgrade cascade to consume.
    // On any failure: fall through to standard synthesize() so the voice
    // flow never crashes — Tier 1 (amplitude) and Tier 0 (binary) cascade
    // handle it from there.
    let mp3Buffer: Buffer;
    let visemeAlignment: Array<{ char: string; startMs: number; endMs: number }> | null = null;
    const wantsViseme =
      persona.id === "voice_rei"
      && getLipsyncMode() === "viseme"
      && typeof (ttsProvider as any).synthesizeWithTimestamps === "function";
    if (wantsViseme) {
      try {
        const res = await (ttsProvider as any).synthesizeWithTimestamps(responseText, ttsOpts);
        mp3Buffer = res.audio;
        visemeAlignment = res.alignment;
      } catch (err: any) {
        voiceReplyLog.warn(
          `[lipsync] /with-timestamps failed (${err?.message ?? err}); falling back to plain synthesize + amplitude/binary cascade`
        );
        mp3Buffer = await ttsProvider.synthesize(responseText, ttsOpts);
      }
    } else {
      mp3Buffer = await ttsProvider.synthesize(responseText, ttsOpts);
    }
    if (visemeAlignment) {
      // Stash alignment on the buffer so the existing cascade (below) can
      // consume it without re-threading a new local through the lengthy
      // voice_rei branch.
      (mp3Buffer as any).__alignment = visemeAlignment;
    }

    if (mp3Buffer.length === 0) {
      voiceReplyLog.warn(`TTS returned empty buffer`);
      return false;
    }

    // Apply post-TTS audio effects (if enabled). Voice-Rei is excluded:
    // ElevenLabs already produces Rei's voice cleanly; the Meepo pitch/reverb
    // chain (AUDIO_FX_*) is a Meepo-character effect and would distort her.
    if (persona.id !== "voice_rei") {
      mp3Buffer = await applyPostTtsFx(mp3Buffer, "mp3");
    }

    // Phase 4 (voice-rei VMC integration): flip Rei's avatar to speaking
    // before audio playback starts; schedule the flip back to idle based on
    // an estimated audio duration. v0 estimates from mp3 byte size assuming
    // ~12 KB/s (covers OpenAI TTS 96 kbps and ElevenLabs mp3_44100_64 with
    // overshoot — better to keep the mouth open a beat longer than to close
    // it mid-syllable on tail samples). v0.1 should hook actual audio-end
    // events (AudioPlayerStatus.Idle) for tighter timing per A.7 lag bands.
    //
    // voice-rei-lipsync-amplitude-and-viseme Phases 2 + 3:
    //   - Default mode is `viseme` (Tier 2 ElevenLabs /with-timestamps).
    //   - `amplitude` falls back to Tier 1 RMS envelope decode.
    //   - Failures cascade viseme -> amplitude -> binary; voice flow never
    //     crashes on lipsync errors.
    //   - C3: cancel the binary-path setTimeout when an upgraded payload
    //     lands and reschedule using decoded duration.
    if (persona.id === "voice_rei") {
      const mode = getLipsyncMode();
      // Step 1: flip to speaking immediately (binary payload) so the
      // avatar starts moving in lock-step with audio queue. OQ-8 default:
      // queue-then-decode-and-upgrade.
      writeVoiceReiSpeakingState(true);
      const audioStartedAtMs = Date.now();
      // Binary fallback duration estimate (carry forward from Phase 4).
      const estDurationMs = Math.max(
        800,
        Math.min(45000, (mp3Buffer.length / 12000) * 1000 + 600)
      );
      let speakingFalseTimer: NodeJS.Timeout | null = setTimeout(() => {
        writeVoiceReiSpeakingState(false);
        speakingFalseTimer = null;
      }, estDurationMs);

      // Helper: cancel the binary timer + reschedule using a decoded
      // duration anchor (C3). We always re-arm a single `speaking: false`
      // timer so a stuck mouth cannot persist past the upgraded payload.
      const reschedule = (durationMs: number, label: string) => {
        if (speakingFalseTimer) {
          clearTimeout(speakingFalseTimer);
          speakingFalseTimer = null;
        }
        // Add a small tail (120ms) so the avatar doesn't close mid-syllable.
        speakingFalseTimer = setTimeout(() => {
          writeVoiceReiSpeakingState(false);
          speakingFalseTimer = null;
        }, durationMs + 120);
        voiceReplyLog.info(
          `[lipsync] mode=${mode} path=${label} durationMs=${durationMs}`
        );
      };

      // Tier 1 helper: decode mp3 -> envelope, write upgraded payload.
      const tryAmplitudePath = async (): Promise<boolean> => {
        try {
          const { computeEnvelope } = await import("./lipsync/amplitudeEnvelope.js");
          const { envelope, durationMs } = await computeEnvelope(mp3Buffer);
          if (envelope.length === 0) return false;
          writeVoiceReiSpeakingState(true, {
            mode: "amplitude",
            audioStartedAtMs,
            frameRateHz: 30,
            envelope,
          });
          reschedule(durationMs, "amplitude");
          return true;
        } catch (err: any) {
          voiceReplyLog.warn(
            `[lipsync] amplitude decode failed (${err?.message ?? err}); falling back to binary`
          );
          return false;
        }
      };

      // Tier 2 helper: ElevenLabs /with-timestamps -> viseme schedule.
      // (Phase 3 hooks this in below; the upgrade is opportunistic and is
      // fired against the SAME mp3Buffer so we don't double-call TTS.)
      const tryVisemePath = async (): Promise<boolean> => {
        // Phase 3 wires this when synthesizeWithTimestamps was called above
        // and stashed the alignment on (mp3Buffer as any).__alignment.
        const alignment = (mp3Buffer as any).__alignment as
          | Array<{ char: string; startMs: number; endMs: number }>
          | undefined;
        if (!alignment || alignment.length === 0) return false;
        try {
          const { mapCharactersToVisemes } = await import("./lipsync/charsToVisemes.js");
          const visemeSchedule = mapCharactersToVisemes(alignment);
          if (visemeSchedule.length === 0) return false;
          writeVoiceReiSpeakingState(true, {
            mode: "viseme",
            audioStartedAtMs,
            visemeSchedule,
          });
          const lastEnd = visemeSchedule[visemeSchedule.length - 1].tEndMs;
          reschedule(lastEnd, "viseme");
          return true;
        } catch (err: any) {
          voiceReplyLog.warn(
            `[lipsync] viseme map failed (${err?.message ?? err}); falling back to amplitude`
          );
          return false;
        }
      };

      // Mode dispatch with cascade: viseme -> amplitude -> binary.
      // We don't await here so the audio queue path is not blocked; decode
      // runs in parallel with the audio start, upgrading the file in-place.
      void (async () => {
        if (mode === "viseme") {
          if (await tryVisemePath()) return;
          if (await tryAmplitudePath()) return;
          voiceReplyLog.info(`[lipsync] mode=viseme path=binary (both upgrades failed)`);
          return;
        }
        if (mode === "amplitude") {
          if (await tryAmplitudePath()) return;
          voiceReplyLog.info(`[lipsync] mode=amplitude path=binary (decode failed)`);
          return;
        }
        // mode === "binary": no upgrade attempt.
        voiceReplyLog.info(`[lipsync] mode=binary path=binary durationMs=${estDurationMs}`);
      })();
    }

    // Queue playback
    speakInGuild(guildId, mp3Buffer, {
      userDisplayName: "[voice-reply]",
    });

    // Log Meepo's spoken voice reply to the ledger as a voice transcript row.
    // Uses source="voice" so the spoken transcript reader picks it up alongside
    // inbound STT. Tags distinguish Meepo spoken output from human inbound.
    const botUserId = voiceState.guild.client.user?.id ?? "system";
    const speakerLabel = persona?.displayName ?? "Meepo";
    appendLedgerEntry({
      guild_id: guildId,
      channel_id: channelId,
      message_id: `voice-reply-${randomUUID()}`,
      author_id: botUserId,
      author_name: speakerLabel,
      timestamp_ms: Date.now(),
      content: responseText,
      tags: `npc,${persona.id},spoken`,
      source: "voice",
      narrative_weight: "primary",
      speaker_id: botUserId,
      session_id: activeSession?.session_id ?? null,
    });

    voiceReplyLog.info(`🔊 ${persona.displayName}: "${responseText}"`);
    return true;
  } catch (err: any) {
    const normalized = normalizeVoiceReplyFailure(err, traceId, interactionId);
    const payload = formatUserFacingError(normalized, {
      fallbackMessage: "⚠️ Meepo couldn't generate a voice reply.",
      trace_id: traceId,
      interaction_id: interactionId,
    });
    voiceReplyLog.error(`Error generating reply: ${err.message ?? err}`, {
      error_code: payload.code,
      failure_class: payload.failureClass,
      retryable: payload.retryable,
      corrective_action_required: payload.correctiveActionRequired,
    });

    // The user explicitly expected a reply on this path; send a safe degraded text response if possible.
    const delivered = await sendDegradedVoiceTextReply({
      voiceState,
      channelId: targetTextChannelId,
      content: payload.content,
    });
    return delivered;
  }
    }
  );
}
