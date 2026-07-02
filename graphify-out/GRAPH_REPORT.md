# Graph Report - meepo-bot/  (2026-04-09)

## Corpus Check
- Large corpus: 964 files · ~2,294,612 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder, or use --no-semantic to run AST-only.

## Summary
- 4927 nodes · 6270 edges · 574 communities detected
- Extraction: 74% EXTRACTED · 26% INFERRED · 0% AMBIGUOUS · INFERRED: 1640 edges (avg confidence: 0.5)
- Token cost: 0 input · 0 output

## God Nodes (most connected - your core abstractions)
1. `causal-debug` - 218 edges
2. `HANDOFF` - 89 edges
3. `HANDOFF_V0` - 85 edges
4. `recap_all` - 59 edges
5. `MEEPO_PRIME` - 54 edges
6. `LOGGING_REFERENCE` - 49 edges
7. `HANDOFF_MEEP_MVP` - 47 edges
8. `MEEPO_PRIME_DOCTRINE` - 43 edges
9. `STARSTORY_SHELL_RESET` - 39 edges
10. `RECAP_SURFACE_MAP` - 38 edges

## Surprising Connections (you probably didn't know these)
- `MEEPO_PRIME_DOCTRINE` --references--> `Logger`  [INFERRED]
  docs\MEEPO_PRIME_DOCTRINE.md → src\utils\logger.ts
- `REPO_SKELETON` --references--> `Logger`  [INFERRED]
  docs\REPO_SKELETON.md → src\utils\logger.ts
- `HANDOFF` --references--> `Logger`  [INFERRED]
  docs\archive\old\HANDOFF.md → src\utils\logger.ts
- `OPS_RUNBOOK` --references--> `Logger`  [INFERRED]
  docs\runtime\OPS_RUNBOOK.md → src\utils\logger.ts
- `REPO_SKELETON` --references--> `MeepoError`  [INFERRED]
  docs\REPO_SKELETON.md → src\errors\meepoError.ts

## Communities

### Community 0 - "Web App Components"
Cohesion: 0.01
Nodes (129): normalizeGuildId(), readPersistedCampaignSelection(), buildBugReportBody(), buildBugReportHref(), normalizeValue(), buildCampaignScopeKey(), normalizeGuildId(), resolveCampaignRouteState() (+121 more)

### Community 1 - "Architecture Docs"
Cohesion: 0.01
Nodes (274): ARCHITECTURE, Architecture Diagram, Awakening Runtime Architecture, Channel Drift Behavior, Commit Model, Design Invariants, Dynamic STT Prompt System, Example Flow (+266 more)

### Community 2 - "Causal Debug Engine"
Cohesion: 0.01
Nodes (217): causal-debug, Causal Links Export, Claimed Links (213), L1012: [pc_jamison] weak intent, L1021: [pc_jamison] weak intent, L1025: [pc_snowflake] weak intent, L1036: [pc_evanora] weak intent, L1056: [pc_snowflake] weak intent (+209 more)

### Community 3 - "Auth & Web Context"
Cohesion: 0.02
Nodes (87): createFallbackContext(), normalizeQueryValue(), resolveWebAuthContext(), resolveWebAuthContextFromInputs(), toAuthorizedGuildsWithCachedMetadata(), toDiscordIconUrl(), WebAuthError, normalizeWarnings() (+79 more)

### Community 4 - "Chunkless Links Architecture"
Cohesion: 0.01
Nodes (152): ARCHITECTURE_CHUNKLESS_LINKS, 1. EligibilityMask (`src/causal/types.ts` + `src/causal/eligibilityMask.ts`), 2. CausalLink Type (`src/causal/types.ts`), 3. Chunkless Causal Link Kernel (`src/causal/extractCausalLinksKernel.ts`), 4. Core Algorithm: 3-Phase Extraction, 5. Scoring Formula, 6. Database Schema (`src/db/schema.sql`), Architecture Components (+144 more)

### Community 5 - "Handoff Documentation"
Cohesion: 0.02
Nodes (97): HANDOFF, Add a New Voice Scope to Logger, Architecture Overview, Audio FX (Optional), Backlog & Future Improvements, Backward Compatibility, Bot Behavior, Character Registry (Phase 1) (+89 more)

### Community 6 - "MeeCap Worker Pipeline"
Cohesion: 0.03
Nodes (80): MEGAMEECAP_WORKER, 1) Action Contract: MEGAMEECAP_UPDATE_CHUNK, 2) Receipt/Meta Invariants (Replay + Debug), 3) Artifact Location and Naming, 4) Failure Modes and Triage, 5) Heartbeat Replay Tool (Developer Infra), 6) `meepo_actions` Logging Artifacts, MegaMeecap Worker Ops Notes (+72 more)

### Community 7 - "Debug & STT System"
Cohesion: 0.02
Nodes (86): DebugSttProvider, HANDOFF_V0, 1. Narrative Authority vs Data Capture (Day 8 - Phase 0), 1. Speaking Scope, 2. Address Triggers, 2. Ledger Includes Bot Replies (FINAL), 3. Latch System, 3. Transform is Mimicry, Not Omniscience (+78 more)

### Community 8 - "Database Layer"
Cohesion: 0.05
Nodes (70): applyMigrations(), applySchema(), applySchemaCompat(), assertTestDbPathSafety(), bootstrapDbAtPath(), ensureDirFor(), getControlDb(), getControlDbPath() (+62 more)

### Community 9 - "MeeCap Fix History"
Cohesion: 0.02
Nodes (86): HANDOFF_MEECAP_FIXES, 1. Duplicate Meecap File Write Removed, 2. Session Label-Based Lookups, 3. Dynamic PC Name Injection, 4. Session Label Parameter Threaded Through, 5. Improved Session Command UX, 6. Registry Enhancement, 7. Meecap Namespace Cleanup (+78 more)

### Community 10 - "Logging System"
Cohesion: 0.03
Nodes (59): Logger, ScopedLogger, LOGGING_REFERENCE, Always visible per default config, `audio-fx` (DEBUG gated), **Auditing Meep Transactions**, `boot` (INFO default), Check current Python environment logs (+51 more)

### Community 11 - "Narrative Debug Panel"
Cohesion: 0.05
Nodes (52): buttonStyle(), disabledButtonStyle(), buildCanonicalShowtimeEventPayload(), buildRecapDedupeKey(), buildTaxonomyPayload(), canAnswerAwakeningPrompt(), canGenerateRecap(), currentPendingMatches() (+44 more)

### Community 12 - "Change Summary Docs"
Cohesion: 0.06
Nodes (53): CHANGES_SUMMARY, 1. DM Proximity-Based Consequences ✅, 2. Tools Organization & Documentation ✅, Annotated Transcript Export, Changes Made:, Changes Summary, Directory Structure:, Documentation Added: (+45 more)

### Community 13 - "Campaign Recaps"
Cohesion: 0.03
Nodes (60): recap_all, Atmosphere and Observations, C2E1, C2E10, C2E11, C2E12, C2E13, C2E14 (+52 more)

### Community 14 - "Guild Registry System"
Cohesion: 0.1
Nodes (50): getGuildSeenDiscordUser(), listGuildSeenDiscordUsers(), mapRow(), normalizeOptional(), normalizeRequired(), upsertGuildSeenDiscordUser(), addRegistryIgnoreToken(), addRegistryIgnoreTokenForResolvedScope() (+42 more)

### Community 15 - "Meepo Prime Doctrine"
Cohesion: 0.04
Nodes (55): MEEPO_PRIME, 1. Operational traces are first-class infrastructure, 2. Structured information compounds, 3. Scope boundaries must remain explicit, 4. Features are written as candidate structure, 5. Simplicity in structure enables complexity in behavior, Activation Criteria for Meepo Prime, AI-Readable Systems (+47 more)

### Community 16 - "Chunkless Links Index"
Cohesion: 0.04
Nodes (49): CHUNKLESS_LINKS_INDEX, Architecture Diagram (Complete), Chunkless Causal Link Pivot - Complete Implementation, Contact & Questions, Core Architecture, Database, Design Decisions Rationale, Document Index (+41 more)

### Community 17 - "Campaign Sky Mapper"
Cohesion: 0.06
Nodes (10): buildCampaignSkyModel(), buildPersonalAnchorNode(), buildVisibleNodes(), sortSessions(), buildNavigation(), buildSessionHref(), clamp(), resolveVisualTuning() (+2 more)

### Community 18 - "Meepo Prime Doctrine v2"
Cohesion: 0.05
Nodes (43): MEEPO_PRIME_DOCTRINE, 1. Operational traces are first-class infrastructure, 2. Structured information compounds, 3. Scope boundaries must remain explicit, 4. Features are written as candidate structure, 5. Simplicity in structure enables complexity in behavior, 6. Build artifacts are first-class operational memory, Activation Criteria (Satisfied) (+35 more)

### Community 19 - "Archive Store"
Cohesion: 0.13
Nodes (38): archiveSession(), buildCampaignScopeDirName(), countArchivedSessionsForGuildCampaign(), findSessionByGuildAndId(), getCampaignDb(), getCampaignDbCandidates(), getControlDbPath(), getGuildCampaignDisplayName() (+30 more)

### Community 20 - "Changelog"
Cohesion: 0.05
Nodes (29): CHANGELOG, Added, Awakening Runtime, B2.5 Hygiene, Changed, Changelog, Doc Hardening & Repo Cleanup Sprint, Fixed (+21 more)

### Community 21 - "Open Alpha ARG"
Cohesion: 0.05
Nodes (37): OPEN_ALPHA_ARG, 10\. Hint System, 11\. First ARG Step: `/awaken`, 12\. Awakening Interaction, 13\. Storytelling Phase, 14\. Session Completion, 15\. Failure State, 16\. Success State (+29 more)

### Community 22 - "Guild Config"
Cohesion: 0.11
Nodes (34): ensureGuildConfig(), getGuildAwakened(), getGuildCanonPersonaId(), getGuildCanonPersonaMode(), getGuildConfig(), getGuildDefaultPersonaId(), getGuildDefaultRecapStyle(), getGuildDefaultTalkMode() (+26 more)

### Community 23 - "Project Meepo Docs"
Cohesion: 0.06
Nodes (36): Project_Meepo, 0. Identity, 1. Meepo V0 – What Exists Today, 2. MeepoMind (Meepo V0.1), 3. Foundational Model, 4. Gravity Model, 5. Embodied Presence, 6. Development Roadmap (+28 more)

### Community 24 - "Overlay System"
Cohesion: 0.06
Nodes (35): OVERLAY, 1. Environment Configuration, 1. Token Loading, 2. Presence Tracking, 2. Registry Setup, 3. OBS Browser Source Setup, 3. Speaking Detection, 4. WebSocket Broadcasting (+27 more)

### Community 25 - "Action Logging"
Cohesion: 0.14
Nodes (31): appendMeepoActionLogEvent(), boolFromEnv(), buildDirtyKey(), buildLedgerIndexMap(), clearMeepoActionLogArtifacts(), compareLedgerIds(), findNearestPrecedingAnchor(), flushDirtyMeepoActionMergedLogs() (+23 more)

### Community 26 - "Causal Lever Math"
Cohesion: 0.06
Nodes (32): CAUSAL_LEVER_MATH, 10) CLI -> Math Mapping (Current), 11) Practical Tuning Logic, 1) Pipeline Structure (Current), 2) Notation, 3) Eligibility and Candidate Universe, 4.1 Cause/effect detection, 4.2 Local candidate generation (+24 more)

### Community 27 - "Economy Engine"
Cohesion: 0.12
Nodes (23): creditMeep(), getBalance(), getBalanceScoped(), spendMeep(), accept(), normalizeText(), reduceNarrativeState(), reject() (+15 more)

### Community 28 - "Context Actions"
Cohesion: 0.13
Nodes (28): buildCompactionDedupeKey(), buildMeepoMindRetrieveDedupeKey(), buildMegameecapChunkDedupeKey(), countOtherInFlightActionsForGuildFamily(), countQueuedActionsForGuildFamily(), enqueueMeepoMindRetrieveIfNeeded(), enqueueMegameecapChunkIfNeeded(), enqueueMiniCompactionIfNeeded() (+20 more)

### Community 29 - "Annotated Recap Renderer"
Cohesion: 0.12
Nodes (22): clearHoverClose(), clearHoverOpen(), getAnchorRect(), handleEntityClick(), handleEntityMouseEnter(), handleEntityMouseLeave(), handlePreviewClose(), scheduleClose() (+14 more)

### Community 30 - "Community 30"
Cohesion: 0.07
Nodes (29): MEGAMEECAP_CANONIZATION_BLUEPRINT, 10) Immediate Next Actions (Week 1), 1) Executive Goal, 2) Current-State Gap Summary, 3.1 Canonical Contracts, 3.2 Derived Outputs, 3.3 Legacy Isolation, 3) Target Architecture (North Star) (+21 more)

### Community 31 - "Community 31"
Cohesion: 0.07
Nodes (1): MemoryStarStoryPort

### Community 32 - "Community 32"
Cohesion: 0.13
Nodes (10): emptyRuntimePanel(), emptySnapshot(), readContextPanel(), readMeepoRuntimeSnapshot(), readRecentEventsPanel(), readRuntimePanel(), readTranscriptHeartbeatPanel(), safeAll() (+2 more)

### Community 33 - "Community 33"
Cohesion: 0.11
Nodes (16): assertProductionAuthEnvironment(), fetchDiscordGuilds(), fetchDiscordGuildsSafe(), normalizeOrigin(), sanitizeTokenGuildSnapshot(), toCompactGuildMetadata(), toDiscordIconUrl(), toTokenGuildIds() (+8 more)

### Community 34 - "Community 34"
Cohesion: 0.2
Nodes (23): buildCampaignScopeDirName(), buildLegacySessionArtifactStem(), buildSessionArtifactStem(), ensureDirIfRequested(), getDataRoot(), resolveCampaignCacheDir(), resolveCampaignDataRoot(), resolveCampaignDbPath() (+15 more)

### Community 35 - "Community 35"
Cohesion: 0.09
Nodes (4): ensureContextRow(), getContextRow(), getCursorAnchor(), getLedgerLinesAfterCursor()

### Community 36 - "Community 36"
Cohesion: 0.18
Nodes (17): applyConsequenceToLoop(), buildActorNameSet(), buildLoop(), computeConfidence(), countOverlap(), extractCausalLoopsFromChunks(), getMentionedActors(), hasAnswerForm() (+9 more)

### Community 37 - "Community 37"
Cohesion: 0.13
Nodes (8): PersistentAmbient(), resolveAmbientProfile(), coerceBoolean(), isRecord(), parseAmbientPreferences(), MeepoVisibilityGate(), useAmbientPreferences(), readAmbientPreferences()

### Community 38 - "Community 38"
Cohesion: 0.18
Nodes (17): buildEventVisualization(), cascadeDeleteForRecompile(), compileAndExportSession(), countDependentMemories(), exportEventsToJSON(), extractEventsViaScaffold(), getAllPCs(), getSession() (+9 more)

### Community 39 - "Community 39"
Cohesion: 0.19
Nodes (14): applySceneTemplates(), buildTemplateContext(), clampDelay(), computeMissingCapabilities(), emitBeat(), executeCommits(), getAwakenCapabilities(), hasContinueMarkerForScene() (+6 more)

### Community 40 - "Community 40"
Cohesion: 0.11
Nodes (19): README, Auth Setup (Track C Run 1), Button Template, Campaign and Session Metadata Editing, Campaign Context Stabilization, Campaign Tabbed Shell, Chronicle Surface, Compendium Surface (R1) (+11 more)

### Community 41 - "Community 41"
Cohesion: 0.16
Nodes (10): applyPrimitiveOption(), buildUtcLabLabel(), cloneSubcommand(), defaultLabelExists(), ensureUniqueLabLabel(), getGuildCampaignDb(), isOfficialCanonSession(), mapLabWakeKindToSessionKind() (+2 more)

### Community 42 - "Community 42"
Cohesion: 0.19
Nodes (11): evaluateClipGate(), extractMeaningfulTokens(), handleTranscription(), hasTokenBypassKeyword(), isBlockedSttTranscript(), isExplicitStopPhrase(), logGateRejection(), normalizeSttPhrase() (+3 more)

### Community 43 - "Community 43"
Cohesion: 0.24
Nodes (15): buildBeatsJsonFromNarrative(), buildMeecapTranscript(), buildNarrativeMeecapPrompts(), buildV1MeecapPrompts(), extractSection(), generateMeecapNarrative(), generateMeecapStub(), generateMeecapV1Json() (+7 more)

### Community 44 - "Community 44"
Cohesion: 0.27
Nodes (12): assertClassificationInputValue(), assertSessionExists(), getPcEntityById(), getSessionSpeakerAttributionState(), getSessionSpeakerClassifications(), getSessionSpeakers(), isSessionRecapReady(), normalizeDisplayName() (+4 more)

### Community 45 - "Community 45"
Cohesion: 0.28
Nodes (14): ensureRuntimeState(), getActiveSessionId(), getConfiguredDiegeticPersonaId(), getGuildMode(), getGuildModeOverride(), getRuntimeDbForGuild(), getRuntimeState(), isGuildAwake() (+6 more)

### Community 46 - "Community 46"
Cohesion: 0.35
Nodes (15): failWithMatches(), findMatches(), getTsFilesUnder(), normalizePath(), printMatches(), relativePath(), runActiveSessionBoundary(), runNoGetDbRuntime() (+7 more)

### Community 47 - "Community 47"
Cohesion: 0.23
Nodes (11): autoRewardMeep(), createMeepTx(), getMeepBalance(), getMeepHistory(), getMeepsDbForScope(), handleBalance(), handleHistory(), handleReward() (+3 more)

### Community 48 - "Community 48"
Cohesion: 0.29
Nodes (14): classifySession(), fetchSessionRows(), fetchUserAnchorRows(), findDefaultOfficialSession(), findSessionById(), formatDateTime(), formatSessionDisplayName(), hasSessionChannelColumn() (+6 more)

### Community 49 - "Community 49"
Cohesion: 0.19
Nodes (7): buildOpenAiTokenLimit(), chat(), getOpenAIClient(), isRetryableError(), OpenAiSttProvider, OpenAiTtsProvider, sleep()

### Community 50 - "Community 50"
Cohesion: 0.27
Nodes (13): buildId(), buildRegistryAddCustomId(), buildRegistryBuilderPromptPayload(), buildRegistryDoneCustomId(), buildRegistryNameModalCustomId(), buildRegistryUserSelectCustomId(), buildRegistryUserSelectPayload(), parseId() (+5 more)

### Community 51 - "Community 51"
Cohesion: 0.3
Nodes (13): buildCandidatePaths(), buildEnvStartupDiagnostics(), buildSnapshot(), collectSecretState(), emitEnvStartupDiagnostics(), fingerprintSecret(), getEnvPolicySnapshot(), initializeEnvPolicy() (+5 more)

### Community 52 - "Community 52"
Cohesion: 0.27
Nodes (12): ensureEventTypeStats(), finalizeStat(), getSession(), initEventTypeStats(), initMetricStats(), loadAllEvents(), loadEventsBySession(), main() (+4 more)

### Community 53 - "Community 53"
Cohesion: 0.14
Nodes (14): session-C2E20-megameecap-base, MegaMeecap — C2E20, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0001 — Lines 2081–2200 (lines=120, sent=120), SEG_0001 — Lines 251–370 (lines=120, sent=120), SEG_0001 — Lines 501–620 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0002 — Lines 2201–2320 (lines=120, sent=120) (+6 more)

### Community 54 - "Community 54"
Cohesion: 0.14
Nodes (14): g_823798700232015886__c_default__s_0097047f-eec8-4927-8d94-d17288ab70e0-megameecap-base, MegaMeecap — offline-whisperx-validation, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0001 — Lines 251–370 (lines=120, sent=120), SEG_0001 — Lines 501–620 (lines=120, sent=120), SEG_0001 — Lines 502–621 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0002 — Lines 371–490 (lines=120, sent=120) (+6 more)

### Community 55 - "Community 55"
Cohesion: 0.14
Nodes (14): SILVER_LANE_OVERVIEW, 1. Goal and Convergence, 2.1 Blobs and links, 2.2 Phases, 2.3 Mass–strength tug-of-war, 2. Core Concepts, 3.1 Hierarchy pipeline (link–links + anneal, multi-level), 3.2 Cycles pipeline (kernel + absorb + anneal, flat links) (+6 more)

### Community 56 - "Community 56"
Cohesion: 0.22
Nodes (5): getStorage(), isRecord(), LocalStorageStarStoryStatePort, parseEvents(), parseSnapshot()

### Community 57 - "Community 57"
Cohesion: 0.27
Nodes (9): demoCampaignSlug(), findBySelection(), findBySlug(), hasSelection(), matchesSelection(), normalizeGuildId(), normalizeSlug(), resolveActiveCampaign() (+1 more)

### Community 58 - "Community 58"
Cohesion: 0.15
Nodes (13): runtime-inspector-source-map, A. Runtime Panel, B. Recent Events Panel, C. Context Snapshot Panel, Canonical Outbound Spoken Voice Write Callsite, D. Spoken Transcript Panel, DebugScope Filter Provenance, Filter Applicability (+5 more)

### Community 59 - "Community 59"
Cohesion: 0.36
Nodes (11): cloneForNextLevel(), computeNextLevel(), ensureStrengthInternal(), getCenterIndex(), getLinkText(), getNodeMass(), getSpanEnd(), getSpanStart() (+3 more)

### Community 60 - "Community 60"
Cohesion: 0.35
Nodes (11): fmtCenter(), fmtKind(), getNodeMap(), getSpan(), isComposite(), renderExpandedNode(), renderHierarchyOutline(), renderHierarchySpansOutline() (+3 more)

### Community 61 - "Community 61"
Cohesion: 0.2
Nodes (3): extractVerbStems(), isHighValueIntent(), sharesSimilarAction()

### Community 62 - "Community 62"
Cohesion: 0.33
Nodes (10): buildTranscript(), buildTranscriptFromLedger(), enforceContiguousLineIndex(), getBronzeTranscript(), getTranscriptLines(), getTranscriptLinesDetailed(), hasBronzeTranscript(), resolveTranscriptDb() (+2 more)

### Community 63 - "Community 63"
Cohesion: 0.24
Nodes (5): getActiveMeepo(), getMeepoDbForGuild(), sleepMeepo(), transformMeepo(), wakeMeepo()

### Community 64 - "Community 64"
Cohesion: 0.29
Nodes (10): buildFallbackTranscriptFromLinks(), getStrengthBridge(), getStrengthInternal(), main(), parseArgs(), parseTimelineTranscript(), percentile(), readJsonFile() (+2 more)

### Community 65 - "Community 65"
Cohesion: 0.17
Nodes (12): DOC_LINK_GRAPH_PHASE_A, ~~apps/web/legacy-vite/README.md~~ (removed in v1.6.0), Candidate Reference Summary, docs/archive/old/HANDOFF_MEECAP_FIXES.md, docs/archive/old/HANDOFF_MEEP_MVP.md, docs/archive/old/HANDOFF_V0.md, docs/archive/old/HANDOFF.md, docs/archive/old/README.md (+4 more)

### Community 66 - "Community 66"
Cohesion: 0.31
Nodes (9): acceptDmDisplayNameResponse(), clearPendingPromptPatch(), getAwaitInputFromState(), getDmDisplayNameFromProgress(), getPendingPromptFromState(), isObject(), repairDmDisplayNameMemory(), resolveAwaitInputFromScene() (+1 more)

### Community 67 - "Community 67"
Cohesion: 0.31
Nodes (8): buildAnnealTrace(), buildTranscriptOutline(), ensureDir(), formatLinkHeader(), renderMetricsMarkdown(), renderTranscriptLine(), writeCausalArtifacts(), writeJson()

### Community 68 - "Community 68"
Cohesion: 0.51
Nodes (10): advanceScene(), initState(), loadState(), markComplete(), parseProgressJson(), resolveDb(), resolveNow(), saveProgress() (+2 more)

### Community 69 - "Community 69"
Cohesion: 0.33
Nodes (10): approveCandidate(), getCandidateWithContext(), getConvoDbForCampaign(), getConvoDbForGuild(), getConvoTail(), getSessionConvo(), insertCandidate(), listPendingCandidates() (+2 more)

### Community 70 - "Community 70"
Cohesion: 0.38
Nodes (10): containsPersonaName(), escapeRe(), firstWordNorm(), getNameVariants(), getPersonaDisplayName(), hasGreetingToName(), isLatchAnchor(), isWakePhrase() (+2 more)

### Community 71 - "Community 71"
Cohesion: 0.36
Nodes (10): compileBronzeTranscriptIfMissing(), ensureBronzeTranscriptExportCached(), ensureWithinBudget(), fuseVoiceEntries(), hasFreshExport(), loadRawEntriesForBronzeCompile(), mapIngestEntries(), parseMetaJson() (+2 more)

### Community 72 - "Community 72"
Cohesion: 0.18
Nodes (11): g_823798700232015882__c_default__s_f29e7b96-8518-4451-8727-927ac2c6336b-megameecap-base, MegaMeecap — f29e7b96-8518-4451-8727-927ac2c6336b, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0001 — Lines 251–370 (lines=120, sent=120), SEG_0001 — Lines 501–620 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0002 — Lines 371–490 (lines=120, sent=120), SEG_0002 — Lines 621–740 (lines=120, sent=120) (+3 more)

### Community 73 - "Community 73"
Cohesion: 0.18
Nodes (11): megameecap_C2E20, MegaMeecap — C2E20, SEG_0001 — Lines 0–249 (lines=250, sent=200), SEG_0002 — Lines 250–499 (lines=250, sent=200), SEG_0003 — Lines 500–749 (lines=250, sent=200), SEG_0004 — Lines 750–999 (lines=250, sent=200), SEG_0005 — Lines 1000–1249 (lines=250, sent=200), SEG_0006 — Lines 1250–1499 (lines=250, sent=200) (+3 more)

### Community 74 - "Community 74"
Cohesion: 0.18
Nodes (11): megameecap_PandaE1, MegaMeecap — PandaE1, SEG_0001 — Lines 0–249 (lines=250, sent=200), SEG_0002 — Lines 250–499 (lines=250, sent=200), SEG_0003 — Lines 500–749 (lines=250, sent=200), SEG_0004 — Lines 750–999 (lines=250, sent=200), SEG_0005 — Lines 1000–1249 (lines=250, sent=200), SEG_0006 — Lines 1250–1499 (lines=250, sent=200) (+3 more)

### Community 75 - "Community 75"
Cohesion: 0.18
Nodes (11): meecap_C2E21, MegaMeecap — C2E21, MegaMeecap — C2E21.5, SEG_0001 — Lines 0–119 (lines=120, sent=120), SEG_0001 — Lines 0–265 (lines=266, sent=266), SEG_0002 — Lines 120–239 (lines=120, sent=120), SEG_0002 — Lines 266–520 (lines=255, sent=255), SEG_0003 — Lines 240–359 (lines=120, sent=120) (+3 more)

### Community 76 - "Community 76"
Cohesion: 0.18
Nodes (11): TRACK_C_RUN5_CLOSEOUT, Automated, Closed Alpha P0 Manual Auth Checklist, Execution Record, Final Doctrine, Goal, Manual, PR Framing (+3 more)

### Community 77 - "Community 77"
Cohesion: 0.18
Nodes (11): INDEX, Causal Engine Index, Golden invariants, Pipeline in 10 lines, Related docs, What it consumes, What it outputs, Where artifacts are written (+3 more)

### Community 78 - "Community 78"
Cohesion: 0.38
Nodes (9): buildId(), buildModalOpenCustomId(), buildModalSubmitCustomId(), buildModalTextPromptPayload(), buildModalTextSubmitModal(), parseId(), parseModalOpenCustomId(), parseModalSubmitCustomId() (+1 more)

### Community 79 - "Community 79"
Cohesion: 0.38
Nodes (7): boostLinkMasses(), classifyLegacyStrength(), extractCausalLinksKernel(), matchPcSpeaker(), scoreCandidate(), scoreTokenOverlap(), thresholdForCause()

### Community 80 - "Community 80"
Cohesion: 0.31
Nodes (6): calculateCombatDensity(), calculateCombatStats(), calculatePlayerAlternationRate(), generateRegimeMasks(), sliceChunkLines(), tokenizeSimple()

### Community 81 - "Community 81"
Cohesion: 0.33
Nodes (7): appendLedgerEntry(), getLedgerContentByMessage(), getLedgerDbForGuild(), getLedgerInRange(), getRecentLedgerText(), getVoiceAwareContext(), resolveNarrativeWeight()

### Community 82 - "Community 82"
Cohesion: 0.4
Nodes (9): getGuildMemoryByKey(), getMemoryByScopeAndKey(), normalizeKey(), normalizeSource(), normalizeTags(), normalizeText(), parseTags(), toMemory() (+1 more)

### Community 83 - "Community 83"
Cohesion: 0.38
Nodes (9): compileTranscript(), fuseVoiceEntries(), hasBronzeTranscript(), loadRawEntries(), main(), mapIngestEntries(), parseArgs(), saveTranscriptFile() (+1 more)

### Community 84 - "Community 84"
Cohesion: 0.4
Nodes (9): escapeRe(), firstWordNorm(), getNameVariants(), hasGreetingToName(), hasMeepoInLine(), isAddressedToMeepo(), isLatchAnchor(), textHasWholeWord() (+1 more)

### Community 85 - "Community 85"
Cohesion: 0.42
Nodes (8): getAllMeepoMemories(), getMeepoMemoriesSection(), getMemoriesByMindspace(), knowsAbout(), resolveMeepoMindDb(), seedInitialMeepoMemories(), seedIntoMindspace(), seedMemoryContentDiffers()

### Community 86 - "Community 86"
Cohesion: 0.42
Nodes (7): findRelevantMeepoInteractions(), formatMeepoInteractionsSection(), getInteractionsDbForGuild(), getInteractionSnippets(), getTriggerContentFromTranscript(), recordMeepoInteraction(), trimToSnippet()

### Community 87 - "Community 87"
Cohesion: 0.33
Nodes (6): hasCausalLinks(), hasCausalLinksSync(), readCausalLinks(), readCausalLinksSync(), readCausalLinksWithMeta(), readCausalLinksWithMetaSync()

### Community 88 - "Community 88"
Cohesion: 0.42
Nodes (8): getSession(), loadAllEvents(), loadEventsBySession(), main(), normalizeToken(), parseArgs(), sanitizeLabel(), tokenize()

### Community 89 - "Community 89"
Cohesion: 0.36
Nodes (6): buildSttPromptFromNames(), buildSttPromptFromRegistry(), mergePromptNames(), normalizeName(), parsePromptNames(), setGuildSttPrompt()

### Community 90 - "Community 90"
Cohesion: 0.22
Nodes (9): session-C2E20-megameecap-base, SEG_0001 — Lines 0–256 (lines=257, sent=257), SEG_0002 — Lines 257–514 (lines=258, sent=258), SEG_0003 — Lines 515–769 (lines=255, sent=255), SEG_0004 — Lines 770–1024 (lines=255, sent=255), SEG_0005 — Lines 1025–1277 (lines=253, sent=253), SEG_0006 — Lines 1278–1531 (lines=254, sent=254), SEG_0007 — Lines 1532–1790 (lines=259, sent=259) (+1 more)

### Community 91 - "Community 91"
Cohesion: 0.43
Nodes (6): buildChannelSelectCustomId(), buildChannelSelectPromptPayload(), getChannelSelectFilter(), pendingValueOrEmpty(), resolveChannelFilter(), toNonEmptyString()

### Community 92 - "Community 92"
Cohesion: 0.46
Nodes (7): absorbSingletons(), getLinkCenter(), getLinkMass(), getLinkText(), percentile(), scoreTokenOverlap(), stats()

### Community 93 - "Community 93"
Cohesion: 0.39
Nodes (5): annealLinks(), computeTier(), percentile(), scoreTokenOverlap(), stats()

### Community 94 - "Community 94"
Cohesion: 0.32
Nodes (3): countConsecutiveEligible(), findNextEligibleLine(), isLineEligible()

### Community 95 - "Community 95"
Cohesion: 0.39
Nodes (6): buildAllEligibleL0Singletons(), getStrengthBridge(), getStrengthInternal(), percentile(), runRounds(), stats()

### Community 96 - "Community 96"
Cohesion: 0.25
Nodes (0): 

### Community 97 - "Community 97"
Cohesion: 0.46
Nodes (5): normalizeGoldCandidateCsvRecord(), normalizeGoldMemoryCsvRecord(), parseMetric(), required(), splitList()

### Community 98 - "Community 98"
Cohesion: 0.57
Nodes (7): clearLatch(), getLatchDbForGuild(), getLatchExpiresAt(), incrementLatchTurn(), isLatchActive(), latchKey(), setLatch()

### Community 99 - "Community 99"
Cohesion: 0.29
Nodes (1): MetricsCollector

### Community 100 - "Community 100"
Cohesion: 0.39
Nodes (5): applyAutoSleepEvaluation(), checkInactivity(), chooseLatestActivityCandidate(), evaluateAutoSleepForGuild(), runAutoSleepCheck()

### Community 101 - "Community 101"
Cohesion: 0.29
Nodes (2): setPresence(), setSpeaking()

### Community 102 - "Community 102"
Cohesion: 0.5
Nodes (7): getBornStarForSession(), listRepairCandidateSessionIds(), materializeBornStarForValidatedSession(), readBornStarRow(), readSessionBirthRow(), repairMissingBornStarsForCampaignScope(), toBornStarRecord()

### Community 103 - "Community 103"
Cohesion: 0.36
Nodes (4): getSessionByLabel(), loadBronzeTranscript(), loadCampaignContext(), loadScaffoldChunks()

### Community 104 - "Community 104"
Cohesion: 0.46
Nodes (7): compileScaffoldForSession(), hasScaffold(), main(), parseArgs(), printReport(), printTrace(), upsertScaffold()

### Community 105 - "Community 105"
Cohesion: 0.46
Nodes (7): getSession(), html_escape(), loadScaffoldChunks(), main(), parseArgs(), render_link(), render_trace()

### Community 106 - "Community 106"
Cohesion: 0.46
Nodes (7): buildEligibleIncludeMask(), buildLlmAdapter(), buildVisualization(), getSession(), main(), parseArgs(), upsertEventsInCampaignDb()

### Community 107 - "Community 107"
Cohesion: 0.39
Nodes (5): baselineFilename(), finalFilename(), metaFilename(), resolveMegameecapOutputDir(), writeMegameecapOutputs()

### Community 108 - "Community 108"
Cohesion: 0.25
Nodes (8): recap_C2E1, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information, Session Recap, Unresolved Threads / Hooks, World-State Changes

### Community 109 - "Community 109"
Cohesion: 0.25
Nodes (8): recap_C2E10, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information, Session Recap, Unresolved Threads / Hooks, World-State Changes

### Community 110 - "Community 110"
Cohesion: 0.25
Nodes (8): recap_C2E11, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information and Discoveries, Session Recap, Unresolved Threads and Hooks, World-State Changes

### Community 111 - "Community 111"
Cohesion: 0.25
Nodes (8): recap_C2E13, Notable Character Moments, Player Decisions and Immediate Consequences, Session Recap, Training and Development, Unresolved Threads, Upcoming Challenges, World-State Changes

### Community 112 - "Community 112"
Cohesion: 0.25
Nodes (8): recap_C2E14, Atmosphere and Observations, Match Outcomes, Notable Character Moments, Overview of the Competition, Player Decisions and Strategies, Session Recap, Unresolved Threads and Future Hooks

### Community 113 - "Community 113"
Cohesion: 0.25
Nodes (8): recap_C2E15, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information, Session Recap, Unresolved Threads / Hooks for Next Session, World-State Changes

### Community 114 - "Community 114"
Cohesion: 0.25
Nodes (8): recap_C2E16, Character Moments, Finals Match Overview, Key Events in the Match, Post-Match Developments, Session Recap, Unresolved Threads, Upcoming Challenges

### Community 115 - "Community 115"
Cohesion: 0.25
Nodes (8): recap_C2E17, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information, Session Recap, Unresolved Threads and Future Hooks, World-State Changes

### Community 116 - "Community 116"
Cohesion: 0.25
Nodes (8): recap_C2E18, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information and Discoveries, Session Recap, Unresolved Threads and Future Hooks, World-State Changes

### Community 117 - "Community 117"
Cohesion: 0.25
Nodes (8): recap_C2E2, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information, Session Recap, Unresolved Threads / Hooks, World-State Changes

### Community 118 - "Community 118"
Cohesion: 0.25
Nodes (8): recap_C2E20, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information, Session Recap, Unresolved Threads / Hooks for Next Session, World-State Changes

### Community 119 - "Community 119"
Cohesion: 0.25
Nodes (8): recap_C2E3, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Consequences, Revealed Information, Session Recap, Unresolved Threads and Hooks, World-State Changes

### Community 120 - "Community 120"
Cohesion: 0.25
Nodes (8): recap_C2E4, Key Events, Notable Character Moments, Overview, Player Decisions and Consequences, Session Recap, Unresolved Threads and Future Hooks, World-State Changes

### Community 121 - "Community 121"
Cohesion: 0.25
Nodes (8): recap_C2E6, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information / Discoveries, Session Recap, Unresolved Threads / Hooks, World-State Changes

### Community 122 - "Community 122"
Cohesion: 0.25
Nodes (8): recap_C2E7, Dagger Tag Challenge, Final Challenge Setup, Key Points for Next Session, Session Recap, Target Practice, Trials of Might Overview, Unresolved Threads

### Community 123 - "Community 123"
Cohesion: 0.25
Nodes (8): recap_C2E8, Conflicts and Outcomes, Notable Character Moments, Player Decisions and Immediate Consequences, Revealed Information / Discoveries, Session Recap, Unresolved Threads / Hooks for Next Session, World-State Changes

### Community 124 - "Community 124"
Cohesion: 0.25
Nodes (8): CLOSED_ALPHA_PHASE0_RELEASE_CONTROL, Branch Alignment Procedure, Closed Alpha Phase 0 Release Control, Closed Alpha Scope Gate, Exit Criteria for Phase 0, Explicitly Deferred Lanes, Integration Branch, Merge Freeze

### Community 125 - "Community 125"
Cohesion: 0.25
Nodes (8): runtime-inspector-verification-matrix, Cross-Scenario Invariants, Runtime Inspector — Manual Verification Matrix, Scenario 1: Bot Idle (no session, no voice), Scenario 2: Session Started, No Voice Traffic, Scenario 3: Voice Connected, User Speaks, STT Accepted, No Reply, Scenario 4: User Speaks, Meepo Replies (Full Interaction), Scenario 5: Bot Stopped / Process Killed

### Community 126 - "Community 126"
Cohesion: 0.52
Nodes (5): buildChoicePromptCustomId(), buildChoicePromptPayload(), getChoicePromptOptions(), resolveChoicePromptValue(), toNonEmptyString()

### Community 127 - "Community 127"
Cohesion: 0.52
Nodes (6): buildAnnealRoundsByNodeId(), buildLineAnnealAnnotations(), ensureDir(), writeHierarchyArtifacts(), writeJson(), writeTsv()

### Community 128 - "Community 128"
Cohesion: 0.52
Nodes (6): bootstrapDeployEnv(), getDiscordErrorCode(), loadEnvFile(), main(), parseCsvIds(), resolveApplicationId()

### Community 129 - "Community 129"
Cohesion: 0.52
Nodes (6): extractDiagnostics(), findNestedMeepoError(), formatUserFacingError(), getErrorCause(), withCorrectiveHints(), withRetryAfterIfPresent()

### Community 130 - "Community 130"
Cohesion: 0.48
Nodes (5): getMeepoContextWorkerStatus(), getWorkerDb(), getWorkerScopedLogger(), runMeepoContextActionWorkerTick(), startMeepoContextActionWorker()

### Community 131 - "Community 131"
Cohesion: 0.38
Nodes (4): computeRetrievalQueryHash(), normalizeRetrievalQueryText(), writeFileAtomic(), writeRetrievalArtifact()

### Community 132 - "Community 132"
Cohesion: 0.52
Nodes (6): buildEventScaffold(), forceSplit(), mergeMicro(), numberEvents(), pickBoundaryReason(), segment()

### Community 133 - "Community 133"
Cohesion: 0.43
Nodes (4): checkAndRecordRecallThrottle(), pruneWindow(), toGuildThrottleKey(), toUserThrottleKey()

### Community 134 - "Community 134"
Cohesion: 0.38
Nodes (3): fixtureRoot(), loadFixtureSession(), loadFixtureTranscript()

### Community 135 - "Community 135"
Cohesion: 0.29
Nodes (2): NextRequest, NextResponse

### Community 136 - "Community 136"
Cohesion: 0.43
Nodes (4): buildSegmentPayload(), buildWrappedSegmentTranscript(), clampContextTexts(), formatTranscriptLines()

### Community 137 - "Community 137"
Cohesion: 0.52
Nodes (6): buildBaselineMarkdown(), buildFinalPrompt(), formatSegmentLines(), orchestrateMegaMeecap(), runFinalPassOnly(), stripSessionRecapSectionIfPresent()

### Community 138 - "Community 138"
Cohesion: 0.52
Nodes (6): appendToIgnore(), appendToYaml(), parseArgs(), resolveCampaignFromArgs(), reviewNames(), savePending()

### Community 139 - "Community 139"
Cohesion: 0.43
Nodes (5): getInteractionCallDiagnostics(), getInteractionSurface(), safeClone(), serializeInteractionError(), shouldRetryAlternateResponsePath()

### Community 140 - "Community 140"
Cohesion: 0.29
Nodes (7): g_823798700232015886__c_homebrew_campaign_2__s_0097047f-eec8-4927-8d94-d17288ab70e0-megameecap-base, MegaMeecap — offline-whisperx-validation, SEG_0001 — Lines 0–249 (lines=250, sent=250), SEG_0002 — Lines 250–502 (lines=253, sent=253), SEG_0003 — Lines 503–756 (lines=254, sent=254), SEG_0004 — Lines 757–1008 (lines=252, sent=252), SEG_0005 — Lines 1009–1078 (lines=70, sent=70)

### Community 141 - "Community 141"
Cohesion: 0.29
Nodes (7): recap_C2E12, Character Dynamics and Strategy, Fleshing Arena Overview, Observations and Interactions, Session Recap, Training and Future Implications, Unresolved Threads

### Community 142 - "Community 142"
Cohesion: 0.29
Nodes (7): recap_C2E19, Combat and Outcomes, Notable Character Moments, Player Decisions and Consequences, Session Recap, Unresolved Threads and Future Hooks, World-State Changes

### Community 143 - "Community 143"
Cohesion: 0.29
Nodes (7): recap_C2E9, Conflicts and Outcomes, Notable Interactions and Discoveries, Player Decisions and Consequences, Session Recap, Unresolved Threads and Future Hooks, World-State Changes

### Community 144 - "Community 144"
Cohesion: 0.29
Nodes (7): CLOSED_ALPHA_PHASE5_DEPLOY_RUNTIME_VERSIONING, Closed Alpha Phase 5 Deploy/Runtime Asset Versioning, Exit Gate (Phase 5), First-Time Host Install, Operational Checks, Runtime Contract, What Is Now Version-Controlled

### Community 145 - "Community 145"
Cohesion: 0.67
Nodes (5): countWords(), detectCause(), detectIntent(), hasActionVerbWithin(), stripPunctuation()

### Community 146 - "Community 146"
Cohesion: 0.6
Nodes (5): buildLexicalCorpusStats(), idfWeight(), lexicalSignals(), scoreTokenOverlapSimple(), tokenize()

### Community 147 - "Community 147"
Cohesion: 0.53
Nodes (4): fmtCenter(), getSpan(), renderTimelineOutline(), renderTranscriptLine()

### Community 148 - "Community 148"
Cohesion: 0.47
Nodes (3): handleClaim(), loadDiscordClientForMissionLog(), resolvePcFromUser()

### Community 149 - "Community 149"
Cohesion: 0.53
Nodes (4): compileEventsFromTranscript(), defaultSegment(), formatTranscript(), normalizeEvents()

### Community 150 - "Community 150"
Cohesion: 0.47
Nodes (3): groupRowsByCampaign(), upsertGoldCandidates(), upsertGoldMemories()

### Community 151 - "Community 151"
Cohesion: 0.6
Nodes (5): buildLabelPrompt(), buildSystemPrompt(), buildUserPrompt(), estimatePromptTokens(), validatePromptBudget()

### Community 152 - "Community 152"
Cohesion: 0.53
Nodes (4): buildAnthropicRequestError(), chatWithAnthropic(), normalizeBodySnippet(), withJsonDirective()

### Community 153 - "Community 153"
Cohesion: 0.6
Nodes (5): buildMeepoPromptBundle(), buildSystemPrompt(), formatIdentitySection(), formatRetrievalSection(), stableHash()

### Community 154 - "Community 154"
Cohesion: 0.6
Nodes (5): extractBracketSlice(), extractFencedContent(), parseJsonArrayFromLlm(), parseJsonFromLlm(), tryParse()

### Community 155 - "Community 155"
Cohesion: 0.53
Nodes (4): getActivePersonaId(), getEffectivePersonaId(), getPersonaDbForGuild(), setActivePersonaId()

### Community 156 - "Community 156"
Cohesion: 0.53
Nodes (4): buildDmDisplayNameText(), normalizeDisplayName(), upsertDmDisplayNameMemory(), upsertGuildMemory()

### Community 157 - "Community 157"
Cohesion: 0.53
Nodes (4): createTraceId(), getObservabilityContext(), getOrCreateTraceId(), runWithObservabilityContext()

### Community 158 - "Community 158"
Cohesion: 0.6
Nodes (5): generateSessionRecapContract(), getSessionRecapContract(), mapToContract(), regenerateSessionRecapContract(), resolveRecapSource()

### Community 159 - "Community 159"
Cohesion: 0.53
Nodes (5): getSessionValidation(), readBronzeLineCount(), readPersistedValidation(), readSessionRow(), validateSessionCompletion()

### Community 160 - "Community 160"
Cohesion: 0.47
Nodes (3): fixtureRoot(), loadFixtureSession(), loadFixtureTranscript()

### Community 161 - "Community 161"
Cohesion: 0.6
Nodes (5): copyDirectoryContents(), ensureDir(), main(), parseArgs(), readScopes()

### Community 162 - "Community 162"
Cohesion: 0.6
Nodes (5): main(), parseArgs(), readPriorMeta(), resolveSession(), toTranscriptLines()

### Community 163 - "Community 163"
Cohesion: 0.6
Nodes (5): getTableColumns(), main(), parseArgs(), toInsertSql(), verifyContiguousLineIndexes()

### Community 164 - "Community 164"
Cohesion: 0.6
Nodes (5): getSessionIdByLabel(), main(), parseArgs(), stableHash(), writeJson()

### Community 165 - "Community 165"
Cohesion: 0.33
Nodes (6): g_823798700232015882__c_homebrew_campaign_2__s_0e3bd4b7-03c9-4833-8381-61cea40b3783-megameecap-base, MegaMeecap — C2E21.5, SEG_0001 — Lines 0–265 (lines=266, sent=266), SEG_0002 — Lines 266–520 (lines=255, sent=255), SEG_0003 — Lines 521–771 (lines=251, sent=251), SEG_0004 — Lines 772–915 (lines=144, sent=144)

### Community 166 - "Community 166"
Cohesion: 0.33
Nodes (6): transcript_C2E20, Compiled: 2026-02-24T19:43:11.593Z, Lines: 2069, Session ID: 74f8f86f-609f-4814-a609-bec2cff41ee7, Source: live, Transcript: C2E20

### Community 167 - "Community 167"
Cohesion: 0.33
Nodes (6): transcript_C2E23, Compiled: 2026-04-06T22:54:41.165Z, Lines: 202, Session ID: e35bcc80-d46a-4de4-82bb-eb55ee08b436, Source: ingest-media, Transcript: C2E23

### Community 168 - "Community 168"
Cohesion: 0.33
Nodes (6): transcript_C2E24, Compiled: 2026-04-07T12:15:17.084Z, Lines: 170, Session ID: 1b414451-1f7f-484e-b5c9-f31328ec209b, Source: ingest-media, Transcript: C2E24

### Community 169 - "Community 169"
Cohesion: 0.33
Nodes (6): recap_C2E5, Key Events and Changes, Notable Discoveries and Lore, Player Decisions and Immediate Consequences, Session Recap, Unresolved Threads and Future Hooks

### Community 170 - "Community 170"
Cohesion: 0.33
Nodes (6): transcript_C2E1, Compiled: 2026-02-18T01:36:03.129Z, Lines: 95, Session ID: 8948afd9-653b-4e15-bdaa-08ac9209cc6d, Source: ingest-media, Transcript: C2E1

### Community 171 - "Community 171"
Cohesion: 0.33
Nodes (6): transcript_C2E10, Compiled: 2026-02-18T01:36:03.086Z, Lines: 196, Session ID: 56dddd5d-4089-47a5-8228-a4e8d4696a79, Source: ingest-media, Transcript: C2E10

### Community 172 - "Community 172"
Cohesion: 0.33
Nodes (6): transcript_C2E11, Compiled: 2026-02-18T01:36:03.078Z, Lines: 202, Session ID: e605c7e4-82f1-4a6a-9537-b10b6e74684a, Source: ingest-media, Transcript: C2E11

### Community 173 - "Community 173"
Cohesion: 0.33
Nodes (6): transcript_C2E12, Compiled: 2026-02-18T01:36:03.073Z, Lines: 203, Session ID: a8de271a-1f60-491f-a8dc-449fdff2d584, Source: ingest-media, Transcript: C2E12

### Community 174 - "Community 174"
Cohesion: 0.33
Nodes (6): transcript_C2E13, Compiled: 2026-02-18T01:36:03.067Z, Lines: 185, Session ID: cf4d6d21-fe75-42ab-8906-705a5ccfbd2a, Source: ingest-media, Transcript: C2E13

### Community 175 - "Community 175"
Cohesion: 0.33
Nodes (6): transcript_C2E14, Compiled: 2026-02-18T01:36:03.061Z, Lines: 190, Session ID: 7af3b426-4e32-426d-b294-cda497c9c9d4, Source: ingest-media, Transcript: C2E14

### Community 176 - "Community 176"
Cohesion: 0.33
Nodes (6): transcript_C2E15, Compiled: 2026-02-18T01:36:03.056Z, Lines: 186, Session ID: 2273d8e9-d079-40fb-a771-bc2159aebfeb, Source: ingest-media, Transcript: C2E15

### Community 177 - "Community 177"
Cohesion: 0.33
Nodes (6): transcript_C2E16, Compiled: 2026-02-18T01:36:03.050Z, Lines: 205, Session ID: 73ab9bfc-e6e1-47bd-b9ff-d613b8dba77a, Source: ingest-media, Transcript: C2E16

### Community 178 - "Community 178"
Cohesion: 0.33
Nodes (6): transcript_C2E17, Compiled: 2026-02-18T01:36:03.045Z, Lines: 199, Session ID: d287546c-daac-42d7-b0bd-e10c9b355201, Source: ingest-media, Transcript: C2E17

### Community 179 - "Community 179"
Cohesion: 0.33
Nodes (6): transcript_C2E18, Compiled: 2026-02-18T01:36:03.039Z, Lines: 177, Session ID: 183af946-7ea5-458a-9669-d20e63af41b3, Source: ingest-media, Transcript: C2E18

### Community 180 - "Community 180"
Cohesion: 0.33
Nodes (6): transcript_C2E19, Compiled: 2026-02-18T01:36:03.034Z, Lines: 203, Session ID: 88b900b4-e4b9-4d86-af9f-70ecc7af9a1e, Source: ingest-media, Transcript: C2E19

### Community 181 - "Community 181"
Cohesion: 0.33
Nodes (6): transcript_C2E2, Compiled: 2026-02-18T01:36:03.125Z, Lines: 79, Session ID: 54954dbb-79bb-40a8-86d2-78c350091505, Source: ingest-media, Transcript: C2E2

### Community 182 - "Community 182"
Cohesion: 0.33
Nodes (6): transcript_C2E3, Compiled: 2026-02-18T01:36:03.121Z, Lines: 112, Session ID: d4037841-7ff4-437f-9ed6-4fb6304750c4, Source: ingest-media, Transcript: C2E3

### Community 183 - "Community 183"
Cohesion: 0.33
Nodes (6): transcript_C2E4, Compiled: 2026-02-18T01:36:03.117Z, Lines: 187, Session ID: c02ded40-31db-438b-be86-631ea883aaa0, Source: ingest-media, Transcript: C2E4

### Community 184 - "Community 184"
Cohesion: 0.33
Nodes (6): transcript_C2E5, Compiled: 2026-02-18T01:36:03.112Z, Lines: 166, Session ID: f5203733-c5cd-4e2e-abb3-cace8fb7b7a5, Source: ingest-media, Transcript: C2E5

### Community 185 - "Community 185"
Cohesion: 0.33
Nodes (6): transcript_C2E6, Compiled: 2026-02-18T01:36:03.106Z, Lines: 188, Session ID: b6032c57-94a8-40d6-ab7f-61f7bc51654f, Source: ingest-media, Transcript: C2E6

### Community 186 - "Community 186"
Cohesion: 0.33
Nodes (6): transcript_C2E7, Compiled: 2026-02-18T01:36:03.101Z, Lines: 196, Session ID: 38e16d0e-87c1-43c2-bee8-ae9b37f8dc7f, Source: ingest-media, Transcript: C2E7

### Community 187 - "Community 187"
Cohesion: 0.33
Nodes (6): transcript_C2E8, Compiled: 2026-02-18T01:36:03.096Z, Lines: 161, Session ID: 672d8917-9a51-439f-8757-79c5c7021131, Source: ingest-media, Transcript: C2E8

### Community 188 - "Community 188"
Cohesion: 0.33
Nodes (6): transcript_C2E9, Compiled: 2026-02-18T01:36:03.091Z, Lines: 146, Session ID: bb88a259-d78a-4ce7-b4a0-b333bc0726e8, Source: ingest-media, Transcript: C2E9

### Community 189 - "Community 189"
Cohesion: 0.33
Nodes (6): meepo-residual-reference-audit, Acceptable Debt, Intentionally Retained Categories, Meepo Residual Reference Audit, Residual Guidance, What Should Be Cleaned When Touched

### Community 190 - "Community 190"
Cohesion: 0.6
Nodes (4): isArchivePath(), renderTemplate(), renderTemplateTree(), resolveMode()

### Community 191 - "Community 191"
Cohesion: 0.5
Nodes (2): buildParticles(), ProtoStar()

### Community 192 - "Community 192"
Cohesion: 0.5
Nodes (2): isTextStopPhrase(), normalizeStopPhrase()

### Community 193 - "Community 193"
Cohesion: 0.7
Nodes (4): hasGuildOperationalAccess(), hasRole(), isDiscordAdmin(), isElevatedForSurface()

### Community 194 - "Community 194"
Cohesion: 0.6
Nodes (3): hasOwn(), requireObjectCommit(), resolveCommitValue()

### Community 195 - "Community 195"
Cohesion: 0.6
Nodes (3): buildRoleSelectPromptCustomId(), buildRoleSelectPromptPayload(), toNonEmptyString()

### Community 196 - "Community 196"
Cohesion: 0.4
Nodes (0): 

### Community 197 - "Community 197"
Cohesion: 0.6
Nodes (3): buildLinkEdges(), extractIntentGraph(), scoreTokenOverlap()

### Community 198 - "Community 198"
Cohesion: 0.4
Nodes (0): 

### Community 199 - "Community 199"
Cohesion: 0.7
Nodes (4): getEnv(), getEnvBool(), getEnvNumber(), hasEnv()

### Community 200 - "Community 200"
Cohesion: 0.5
Nodes (2): parseCsvLine(), readCsvRows()

### Community 201 - "Community 201"
Cohesion: 0.5
Nodes (2): buildExcerpt(), formatLines()

### Community 202 - "Community 202"
Cohesion: 0.6
Nodes (4): formatSpeakerLine(), hasExistingSpeakerPrefix(), resolveSpeakerAttribution(), resolveSpeakerLabel()

### Community 203 - "Community 203"
Cohesion: 0.7
Nodes (4): getMissionById(), listMissions(), loadMissionsFromDisk(), reloadMissions()

### Community 204 - "Community 204"
Cohesion: 0.4
Nodes (0): 

### Community 205 - "Community 205"
Cohesion: 0.7
Nodes (4): clampInt(), isCountedLine(), isIncludedLine(), segmentTranscript()

### Community 206 - "Community 206"
Cohesion: 0.7
Nodes (4): buildMockConsequences(), buildMockIntents(), buildMockTranscript(), testDistanceFirstScoring()

### Community 207 - "Community 207"
Cohesion: 0.4
Nodes (0): 

### Community 208 - "Community 208"
Cohesion: 0.7
Nodes (4): loadExistingLabeledEvents(), loadScaffold(), main(), parseArgs()

### Community 209 - "Community 209"
Cohesion: 0.7
Nodes (4): exportLabeledEventsToJson(), exportLabeledEventsToText(), persistLabeledEvents(), persistLabeledEventsToDb()

### Community 210 - "Community 210"
Cohesion: 0.7
Nodes (4): buildMarkdown(), main(), parseArgs(), resolveSession()

### Community 211 - "Community 211"
Cohesion: 0.7
Nodes (4): extractSessionIdFromFilename(), generateBeats(), parseArgs(), resolveSessionIdByLabel()

### Community 212 - "Community 212"
Cohesion: 0.7
Nodes (3): applyCarryBounds(), buildCarryBlock(), estimateChars()

### Community 213 - "Community 213"
Cohesion: 0.7
Nodes (4): loadSessionTranscriptRows(), parseArgs(), resolveCampaignFromArgs(), scanNames()

### Community 214 - "Community 214"
Cohesion: 0.7
Nodes (4): getSessionIdByLabel(), main(), parseArgs(), parseNumberList()

### Community 215 - "Community 215"
Cohesion: 0.5
Nodes (2): getOrCreatePlayer(), speakInGuild()

### Community 216 - "Community 216"
Cohesion: 0.4
Nodes (0): 

### Community 217 - "Community 217"
Cohesion: 0.4
Nodes (0): 

### Community 218 - "Community 218"
Cohesion: 0.7
Nodes (4): getMediaFiles(), main(), parseArgs(), printHelp()

### Community 219 - "Community 219"
Cohesion: 0.4
Nodes (5): session-C2E20-megameecap-chunk-0001-4c3fb797-335f-4364-9977-17cf6fdf385d-f641d552-3b76-49fc-a68b-057e355c0f76-megameecap-chunk-v1, MegaMeecap — C2E20, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0003 — Lines 241–250 (lines=10, sent=10)

### Community 220 - "Community 220"
Cohesion: 0.4
Nodes (5): session-C2E20-megameecap-chunk-0002-b2158579-9397-4800-84ef-032070cc2693-1fd9c428-7ad5-4834-9987-0f464545066d-megameecap-chunk-v1, MegaMeecap — C2E20, SEG_0001 — Lines 251–370 (lines=120, sent=120), SEG_0002 — Lines 371–490 (lines=120, sent=120), SEG_0003 — Lines 491–500 (lines=10, sent=10)

### Community 221 - "Community 221"
Cohesion: 0.4
Nodes (5): session-C2E20-megameecap-chunk-0003-75bdb169-28e8-41d5-89b2-d69d684f0d6f-c5b36d81-885d-485e-adf2-d6fc1b31d9a2-megameecap-chunk-v1, MegaMeecap — C2E20, SEG_0001 — Lines 501–620 (lines=120, sent=120), SEG_0002 — Lines 621–740 (lines=120, sent=120), SEG_0003 — Lines 741–750 (lines=10, sent=10)

### Community 222 - "Community 222"
Cohesion: 0.4
Nodes (5): session-C2E20-megameecap-chunk-0009-994ac5b8-dd58-40a6-951a-3e73c4e81ed8-0fa37dcd-b1be-4f97-b886-a1ceece9d025-megameecap-chunk-v1, MegaMeecap — C2E20, SEG_0001 — Lines 2081–2200 (lines=120, sent=120), SEG_0002 — Lines 2201–2320 (lines=120, sent=120), SEG_0003 — Lines 2321–2330 (lines=10, sent=10)

### Community 223 - "Community 223"
Cohesion: 0.4
Nodes (5): session-C2E21-megameecap-base, MegaMeecap — C2E21, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0003 — Lines 241–250 (lines=10, sent=10)

### Community 224 - "Community 224"
Cohesion: 0.4
Nodes (5): session-C2E21-megameecap-chunk-0001-c267452e-f003-49c1-a916-4d60abbdf35b-e4b431b8-e870-4854-98b7-ad5d0089dae0-megameecap-chunk-v1, MegaMeecap — C2E21, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0003 — Lines 241–250 (lines=10, sent=10)

### Community 225 - "Community 225"
Cohesion: 0.4
Nodes (5): g_823798700232015882__c_default__s_f29e7b96-8518-4451-8727-927ac2c6336b-megameecap-chunk-0001-c55e81c6-e3a3-4c52-9396-02d228e1f9d9-b5ada353-ceff-4102-ac03-049ff81611b5-megameecap-chunk-v1, MegaMeecap — f29e7b96-8518-4451-8727-927ac2c6336b, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0003 — Lines 241–250 (lines=10, sent=10)

### Community 226 - "Community 226"
Cohesion: 0.4
Nodes (5): g_823798700232015882__c_default__s_f29e7b96-8518-4451-8727-927ac2c6336b-megameecap-chunk-0002-8fb8a3c5-c2ad-4036-b40a-e827c115f2a8-3e47874d-40da-4b53-b074-53396504a0bf-megameecap-chunk-v1, MegaMeecap — f29e7b96-8518-4451-8727-927ac2c6336b, SEG_0001 — Lines 251–370 (lines=120, sent=120), SEG_0002 — Lines 371–490 (lines=120, sent=120), SEG_0003 — Lines 491–500 (lines=10, sent=10)

### Community 227 - "Community 227"
Cohesion: 0.4
Nodes (5): g_823798700232015882__c_default__s_f29e7b96-8518-4451-8727-927ac2c6336b-megameecap-chunk-0003-5ec78206-3cff-44ce-8e1d-f0f7cd4d686a-74578a77-61c6-497d-b0d6-3f097ec71f55-megameecap-chunk-v1, MegaMeecap — f29e7b96-8518-4451-8727-927ac2c6336b, SEG_0001 — Lines 501–620 (lines=120, sent=120), SEG_0002 — Lines 621–740 (lines=120, sent=120), SEG_0003 — Lines 741–750 (lines=10, sent=10)

### Community 228 - "Community 228"
Cohesion: 0.4
Nodes (5): g_823798700232015886__c_default__s_0097047f-eec8-4927-8d94-d17288ab70e0-megameecap-chunk-0001-11a4883e-15c8-44a2-ba92-b27a84ed57dd-6006eb57-7650-4e6e-a48e-6b63e767f058-megameecap-chunk-v1, MegaMeecap — offline-whisperx-validation, SEG_0001 — Lines 1–120 (lines=120, sent=120), SEG_0002 — Lines 121–240 (lines=120, sent=120), SEG_0003 — Lines 241–250 (lines=10, sent=10)

### Community 229 - "Community 229"
Cohesion: 0.4
Nodes (5): g_823798700232015886__c_default__s_0097047f-eec8-4927-8d94-d17288ab70e0-megameecap-chunk-0002-7381bf12-ec5a-4b78-a07e-67893ab17d61-0329bc97-145a-430b-983f-829e340ec682-megameecap-chunk-v1, MegaMeecap — offline-whisperx-validation, SEG_0001 — Lines 251–370 (lines=120, sent=120), SEG_0002 — Lines 371–490 (lines=120, sent=120), SEG_0003 — Lines 491–500 (lines=10, sent=10)

### Community 230 - "Community 230"
Cohesion: 0.4
Nodes (5): g_823798700232015886__c_default__s_0097047f-eec8-4927-8d94-d17288ab70e0-megameecap-chunk-0003-77eed02b-784f-468b-a2b9-45eae3c457de-62f74c8e-4d8b-40f3-a2fa-e34b05f0e215-megameecap-chunk-v1, MegaMeecap — offline-whisperx-validation, SEG_0001 — Lines 502–621 (lines=120, sent=120), SEG_0002 — Lines 622–741 (lines=120, sent=120), SEG_0003 — Lines 742–751 (lines=10, sent=10)

### Community 231 - "Community 231"
Cohesion: 0.4
Nodes (5): g_823798700232015886__c_default__s_0097047f-eec8-4927-8d94-d17288ab70e0-megameecap-chunk-0003-fec80e20-591a-4cde-8573-639429db6248-ec8b114f-188a-4439-9172-69f3455b933b-megameecap-chunk-v1, MegaMeecap — offline-whisperx-validation, SEG_0001 — Lines 501–620 (lines=120, sent=120), SEG_0002 — Lines 621–740 (lines=120, sent=120), SEG_0003 — Lines 741–750 (lines=10, sent=10)

### Community 232 - "Community 232"
Cohesion: 0.4
Nodes (5): g_823798700232015882__c_homebrew_campaign_2__s_f29e7b96-8518-4451-8727-927ac2c6336b-megameecap-base, MegaMeecap — C2E22, SEG_0001 — Lines 0–253 (lines=254, sent=254), SEG_0002 — Lines 254–509 (lines=256, sent=256), SEG_0003 — Lines 510–626 (lines=117, sent=117)

### Community 233 - "Community 233"
Cohesion: 0.4
Nodes (5): session-C2E21-megameecap-base, SEG_0001 — Lines 0–119 (lines=120, sent=120), SEG_0002 — Lines 120–239 (lines=120, sent=120), SEG_0003 — Lines 240–359 (lines=120, sent=120), SEG_0004 — Lines 360–363 (lines=4, sent=4)

### Community 234 - "Community 234"
Cohesion: 0.4
Nodes (5): meecap_C2E22, MegaMeecap — C2E22, SEG_0001 — Lines 0–253 (lines=254, sent=254), SEG_0002 — Lines 254–509 (lines=256, sent=256), SEG_0003 — Lines 510–626 (lines=117, sent=117)

### Community 235 - "Community 235"
Cohesion: 0.4
Nodes (5): DOC_INVENTORY_PHASE_A, Documentation Inventory - Phase A (March 10, 2026), Inventory, Legend, Phase B Candidates (Do Not Move Yet)

### Community 236 - "Community 236"
Cohesion: 0.4
Nodes (5): namespace-doctrine, Canonical Meanings, Internal Naming Policy, Namespace Doctrine, Practical Interpretation

### Community 237 - "Community 237"
Cohesion: 0.67
Nodes (2): acquireLock(), isPidRunning()

### Community 238 - "Community 238"
Cohesion: 1.0
Nodes (3): deleteGuildRowsIfTableExists(), resetAwakeningForGuild(), tableExists()

### Community 239 - "Community 239"
Cohesion: 0.67
Nodes (2): buildContinueCustomId(), buildContinuePromptPayload()

### Community 240 - "Community 240"
Cohesion: 0.83
Nodes (3): normalizeCampaignSlugLookup(), resolveGuildScopedSlugCollision(), slugifyCampaignScopeName()

### Community 241 - "Community 241"
Cohesion: 0.83
Nodes (3): createShowtimeCampaign(), getShowtimeCampaignBySlug(), listShowtimeCampaigns()

### Community 242 - "Community 242"
Cohesion: 0.83
Nodes (3): buildActorNameSet(), getMentionedActors(), mentionsActor()

### Community 243 - "Community 243"
Cohesion: 0.83
Nodes (3): bundleYesNo(), isYesNoPrompt(), matchPcSpeaker()

### Community 244 - "Community 244"
Cohesion: 0.83
Nodes (3): percentile(), runCausalCycles(), stats()

### Community 245 - "Community 245"
Cohesion: 0.5
Nodes (0): 

### Community 246 - "Community 246"
Cohesion: 0.83
Nodes (3): calculateOverlap(), findRelevantBeats(), toLineSet()

### Community 247 - "Community 247"
Cohesion: 0.83
Nodes (3): normalizeText(), normalizeTexts(), tryLoadRegistry()

### Community 248 - "Community 248"
Cohesion: 0.83
Nodes (3): allocatePcId(), buildPcRegistryEntry(), toSnakeCase()

### Community 249 - "Community 249"
Cohesion: 0.5
Nodes (1): AwakenScriptError

### Community 250 - "Community 250"
Cohesion: 0.83
Nodes (3): deriveLifecycleState(), getGuildActiveSession(), guildAwakened()

### Community 251 - "Community 251"
Cohesion: 0.67
Nodes (2): getOfficialSessionLabels(), getOfficialSessionRows()

### Community 252 - "Community 252"
Cohesion: 0.5
Nodes (0): 

### Community 253 - "Community 253"
Cohesion: 0.5
Nodes (0): 

### Community 254 - "Community 254"
Cohesion: 0.83
Nodes (3): getSession(), loadScaffoldChunks(), main()

### Community 255 - "Community 255"
Cohesion: 0.83
Nodes (3): formatCausalLinksProvenance(), formatTimestampNy(), hashParams()

### Community 256 - "Community 256"
Cohesion: 0.67
Nodes (2): main(), parseArgs()

### Community 257 - "Community 257"
Cohesion: 0.83
Nodes (3): applyPostTtsFx(), resolveFfmpegCommand(), runFfmpeg()

### Community 258 - "Community 258"
Cohesion: 0.67
Nodes (2): joinVoice(), setupDisconnectHandlers()

### Community 259 - "Community 259"
Cohesion: 0.67
Nodes (2): DeepgramSttProvider, readErrorMessage()

### Community 260 - "Community 260"
Cohesion: 0.83
Nodes (3): cleanTranscript(), main(), parseArgs()

### Community 261 - "Community 261"
Cohesion: 0.5
Nodes (4): README, Files, pan_pan_land Gold Memory Data, Typical Flow

### Community 262 - "Community 262"
Cohesion: 0.67
Nodes (0): 

### Community 263 - "Community 263"
Cohesion: 1.0
Nodes (2): executeJoinVoiceAndSpeakAction(), postFallbackLine()

### Community 264 - "Community 264"
Cohesion: 0.67
Nodes (0): 

### Community 265 - "Community 265"
Cohesion: 1.0
Nodes (2): ensureArrayInput(), handleAppendRegistryYamlCommit()

### Community 266 - "Community 266"
Cohesion: 0.67
Nodes (0): 

### Community 267 - "Community 267"
Cohesion: 0.67
Nodes (0): 

### Community 268 - "Community 268"
Cohesion: 0.67
Nodes (0): 

### Community 269 - "Community 269"
Cohesion: 1.0
Nodes (2): classifyChunkOoc(), classifyChunkOocCached()

### Community 270 - "Community 270"
Cohesion: 1.0
Nodes (2): detectConsequence(), detectEffect()

### Community 271 - "Community 271"
Cohesion: 1.0
Nodes (2): inferNodeKind(), withInferredNodeKind()

### Community 272 - "Community 272"
Cohesion: 1.0
Nodes (2): normalizeByKey(), reweightEdgesBackward()

### Community 273 - "Community 273"
Cohesion: 1.0
Nodes (2): scoreEdgesForward(), sumIdf()

### Community 274 - "Community 274"
Cohesion: 0.67
Nodes (0): 

### Community 275 - "Community 275"
Cohesion: 1.0
Nodes (2): loadGptcap(), validateGptcap()

### Community 276 - "Community 276"
Cohesion: 0.67
Nodes (0): 

### Community 277 - "Community 277"
Cohesion: 0.67
Nodes (0): 

### Community 278 - "Community 278"
Cohesion: 0.67
Nodes (0): 

### Community 279 - "Community 279"
Cohesion: 1.0
Nodes (2): isValidEventType(), normalizeEventType()

### Community 280 - "Community 280"
Cohesion: 1.0
Nodes (2): labelScaffoldBatch(), parseAndValidateResponse()

### Community 281 - "Community 281"
Cohesion: 0.67
Nodes (0): 

### Community 282 - "Community 282"
Cohesion: 1.0
Nodes (2): buildEligibilityMasksFromRegimeMasks(), markSpans()

### Community 283 - "Community 283"
Cohesion: 0.67
Nodes (0): 

### Community 284 - "Community 284"
Cohesion: 0.67
Nodes (0): 

### Community 285 - "Community 285"
Cohesion: 1.0
Nodes (2): getDevUserIdSet(), isDevUser()

### Community 286 - "Community 286"
Cohesion: 0.67
Nodes (0): 

### Community 287 - "Community 287"
Cohesion: 1.0
Nodes (2): getLatestRealSessionLabel(), getNextSessionLabel()

### Community 288 - "Community 288"
Cohesion: 0.67
Nodes (0): 

### Community 289 - "Community 289"
Cohesion: 1.0
Nodes (2): computeSegmentationMetrics(), percentile()

### Community 290 - "Community 290"
Cohesion: 0.67
Nodes (0): 

### Community 291 - "Community 291"
Cohesion: 0.67
Nodes (0): 

### Community 292 - "Community 292"
Cohesion: 0.67
Nodes (0): 

### Community 293 - "Community 293"
Cohesion: 0.67
Nodes (0): 

### Community 294 - "Community 294"
Cohesion: 0.67
Nodes (0): 

### Community 295 - "Community 295"
Cohesion: 0.67
Nodes (0): 

### Community 296 - "Community 296"
Cohesion: 0.67
Nodes (0): 

### Community 297 - "Community 297"
Cohesion: 0.67
Nodes (0): 

### Community 298 - "Community 298"
Cohesion: 0.67
Nodes (0): 

### Community 299 - "Community 299"
Cohesion: 0.67
Nodes (0): 

### Community 300 - "Community 300"
Cohesion: 0.67
Nodes (0): 

### Community 301 - "Community 301"
Cohesion: 0.67
Nodes (0): 

### Community 302 - "Community 302"
Cohesion: 0.67
Nodes (0): 

### Community 303 - "Community 303"
Cohesion: 0.67
Nodes (0): 

### Community 304 - "Community 304"
Cohesion: 0.67
Nodes (1): FakeConnection

### Community 305 - "Community 305"
Cohesion: 0.67
Nodes (0): 

### Community 306 - "Community 306"
Cohesion: 0.67
Nodes (0): 

### Community 307 - "Community 307"
Cohesion: 1.0
Nodes (2): main(), parseArgs()

### Community 308 - "Community 308"
Cohesion: 1.0
Nodes (2): main(), parseArgs()

### Community 309 - "Community 309"
Cohesion: 1.0
Nodes (2): main(), parseArgs()

### Community 310 - "Community 310"
Cohesion: 1.0
Nodes (2): main(), parseArgs()

### Community 311 - "Community 311"
Cohesion: 0.67
Nodes (3): g_1013534817155027077__c_campaign_alpha__s_4316952d-ab65-4ff1-a080-5852e9e4c609-megameecap-base, MegaMeecap — 4316952d-ab65-4ff1-a080-5852e9e4c609, SEG_0001 — Lines 0–3 (lines=4, sent=4)

### Community 312 - "Community 312"
Cohesion: 0.67
Nodes (3): g_1013534817155027077__c_campaign_alpha__s_a11a4384-5e26-4784-aea5-3212cb412636-megameecap-base, MegaMeecap — a11a4384-5e26-4784-aea5-3212cb412636, SEG_0001 — Lines 0–2 (lines=3, sent=3)

### Community 313 - "Community 313"
Cohesion: 0.67
Nodes (3): g_823798700232015882__c_homebrew_campaign_2__s_44be0d4e-f024-4c55-aa81-80a90ba94ec0-megameecap-base, MegaMeecap — 44be0d4e-f024-4c55-aa81-80a90ba94ec0, SEG_0001 — Lines 0–1 (lines=2, sent=2)

### Community 314 - "Community 314"
Cohesion: 0.67
Nodes (3): g_823798700232015882__c_homebrew_campaign_2__s_870ded58-1400-4406-bf0a-d50380072b39-megameecap-base, MegaMeecap — recap C2E21, SEG_0001 — Lines 0–117 (lines=118, sent=118)

### Community 315 - "Community 315"
Cohesion: 0.67
Nodes (3): megameecap_C2E23, MegaMeecap — C2E23, Segment SEG_0001 (range [0–201], lines=202, sent=200)

### Community 316 - "Community 316"
Cohesion: 0.67
Nodes (3): megameecap_C2E24, MegaMeecap — C2E24, Segment SEG_0001 (range [0–169], lines=170, sent=170)

### Community 317 - "Community 317"
Cohesion: 0.67
Nodes (3): g_1482201450028470403__c_test_campaign_3172026__s_62c312d3-5172-48e8-96c4-3e95cae44fcb-megameecap-base, MegaMeecap — swappin STT, SEG_0001 — Lines 0–5 (lines=6, sent=6)

### Community 318 - "Community 318"
Cohesion: 0.67
Nodes (3): g_1482201450028470403__c_test_campaign_3172026__s_995ae60b-bf8a-44e1-9081-be22c9892f4a-megameecap-base, MegaMeecap — Deepgram, SEG_0001 — Lines 0–11 (lines=12, sent=12)

### Community 319 - "Community 319"
Cohesion: 0.67
Nodes (3): meecap_C2E23, MegaMeecap — C2E23, Segment SEG_0001 (range [0–201], lines=202, sent=200)

### Community 320 - "Community 320"
Cohesion: 0.67
Nodes (3): meecap_C2E24, MegaMeecap — C2E24, Segment SEG_0001 (range [0–169], lines=170, sent=170)

### Community 321 - "Community 321"
Cohesion: 0.67
Nodes (3): transcript_C2E20, Compiled: 2026-02-19T18:24:22.540Z, Lines: 2399

### Community 322 - "Community 322"
Cohesion: 0.67
Nodes (3): STUB_STABILIZATION_AUDIT, Result, Validation Gate

### Community 323 - "Community 323"
Cohesion: 1.0
Nodes (0): 

### Community 324 - "Community 324"
Cohesion: 1.0
Nodes (0): 

### Community 325 - "Community 325"
Cohesion: 1.0
Nodes (0): 

### Community 326 - "Community 326"
Cohesion: 1.0
Nodes (0): 

### Community 327 - "Community 327"
Cohesion: 1.0
Nodes (0): 

### Community 328 - "Community 328"
Cohesion: 1.0
Nodes (0): 

### Community 329 - "Community 329"
Cohesion: 1.0
Nodes (0): 

### Community 330 - "Community 330"
Cohesion: 1.0
Nodes (0): 

### Community 331 - "Community 331"
Cohesion: 1.0
Nodes (0): 

### Community 332 - "Community 332"
Cohesion: 1.0
Nodes (0): 

### Community 333 - "Community 333"
Cohesion: 1.0
Nodes (0): 

### Community 334 - "Community 334"
Cohesion: 1.0
Nodes (0): 

### Community 335 - "Community 335"
Cohesion: 1.0
Nodes (0): 

### Community 336 - "Community 336"
Cohesion: 1.0
Nodes (0): 

### Community 337 - "Community 337"
Cohesion: 1.0
Nodes (0): 

### Community 338 - "Community 338"
Cohesion: 1.0
Nodes (0): 

### Community 339 - "Community 339"
Cohesion: 1.0
Nodes (0): 

### Community 340 - "Community 340"
Cohesion: 1.0
Nodes (0): 

### Community 341 - "Community 341"
Cohesion: 1.0
Nodes (0): 

### Community 342 - "Community 342"
Cohesion: 1.0
Nodes (0): 

### Community 343 - "Community 343"
Cohesion: 1.0
Nodes (0): 

### Community 344 - "Community 344"
Cohesion: 1.0
Nodes (0): 

### Community 345 - "Community 345"
Cohesion: 1.0
Nodes (0): 

### Community 346 - "Community 346"
Cohesion: 1.0
Nodes (0): 

### Community 347 - "Community 347"
Cohesion: 1.0
Nodes (0): 

### Community 348 - "Community 348"
Cohesion: 1.0
Nodes (0): 

### Community 349 - "Community 349"
Cohesion: 1.0
Nodes (0): 

### Community 350 - "Community 350"
Cohesion: 1.0
Nodes (0): 

### Community 351 - "Community 351"
Cohesion: 1.0
Nodes (0): 

### Community 352 - "Community 352"
Cohesion: 1.0
Nodes (0): 

### Community 353 - "Community 353"
Cohesion: 1.0
Nodes (0): 

### Community 354 - "Community 354"
Cohesion: 1.0
Nodes (0): 

### Community 355 - "Community 355"
Cohesion: 1.0
Nodes (0): 

### Community 356 - "Community 356"
Cohesion: 1.0
Nodes (0): 

### Community 357 - "Community 357"
Cohesion: 1.0
Nodes (0): 

### Community 358 - "Community 358"
Cohesion: 1.0
Nodes (0): 

### Community 359 - "Community 359"
Cohesion: 1.0
Nodes (0): 

### Community 360 - "Community 360"
Cohesion: 1.0
Nodes (0): 

### Community 361 - "Community 361"
Cohesion: 1.0
Nodes (0): 

### Community 362 - "Community 362"
Cohesion: 1.0
Nodes (0): 

### Community 363 - "Community 363"
Cohesion: 1.0
Nodes (0): 

### Community 364 - "Community 364"
Cohesion: 1.0
Nodes (0): 

### Community 365 - "Community 365"
Cohesion: 1.0
Nodes (0): 

### Community 366 - "Community 366"
Cohesion: 1.0
Nodes (0): 

### Community 367 - "Community 367"
Cohesion: 1.0
Nodes (0): 

### Community 368 - "Community 368"
Cohesion: 1.0
Nodes (0): 

### Community 369 - "Community 369"
Cohesion: 1.0
Nodes (0): 

### Community 370 - "Community 370"
Cohesion: 1.0
Nodes (0): 

### Community 371 - "Community 371"
Cohesion: 1.0
Nodes (0): 

### Community 372 - "Community 372"
Cohesion: 1.0
Nodes (0): 

### Community 373 - "Community 373"
Cohesion: 1.0
Nodes (0): 

### Community 374 - "Community 374"
Cohesion: 1.0
Nodes (0): 

### Community 375 - "Community 375"
Cohesion: 1.0
Nodes (0): 

### Community 376 - "Community 376"
Cohesion: 1.0
Nodes (0): 

### Community 377 - "Community 377"
Cohesion: 1.0
Nodes (0): 

### Community 378 - "Community 378"
Cohesion: 1.0
Nodes (0): 

### Community 379 - "Community 379"
Cohesion: 1.0
Nodes (0): 

### Community 380 - "Community 380"
Cohesion: 1.0
Nodes (0): 

### Community 381 - "Community 381"
Cohesion: 1.0
Nodes (0): 

### Community 382 - "Community 382"
Cohesion: 1.0
Nodes (0): 

### Community 383 - "Community 383"
Cohesion: 1.0
Nodes (0): 

### Community 384 - "Community 384"
Cohesion: 1.0
Nodes (0): 

### Community 385 - "Community 385"
Cohesion: 1.0
Nodes (0): 

### Community 386 - "Community 386"
Cohesion: 1.0
Nodes (0): 

### Community 387 - "Community 387"
Cohesion: 1.0
Nodes (0): 

### Community 388 - "Community 388"
Cohesion: 1.0
Nodes (0): 

### Community 389 - "Community 389"
Cohesion: 1.0
Nodes (0): 

### Community 390 - "Community 390"
Cohesion: 1.0
Nodes (0): 

### Community 391 - "Community 391"
Cohesion: 1.0
Nodes (0): 

### Community 392 - "Community 392"
Cohesion: 1.0
Nodes (0): 

### Community 393 - "Community 393"
Cohesion: 1.0
Nodes (0): 

### Community 394 - "Community 394"
Cohesion: 1.0
Nodes (0): 

### Community 395 - "Community 395"
Cohesion: 1.0
Nodes (0): 

### Community 396 - "Community 396"
Cohesion: 1.0
Nodes (0): 

### Community 397 - "Community 397"
Cohesion: 1.0
Nodes (0): 

### Community 398 - "Community 398"
Cohesion: 1.0
Nodes (0): 

### Community 399 - "Community 399"
Cohesion: 1.0
Nodes (0): 

### Community 400 - "Community 400"
Cohesion: 1.0
Nodes (0): 

### Community 401 - "Community 401"
Cohesion: 1.0
Nodes (0): 

### Community 402 - "Community 402"
Cohesion: 1.0
Nodes (0): 

### Community 403 - "Community 403"
Cohesion: 1.0
Nodes (0): 

### Community 404 - "Community 404"
Cohesion: 1.0
Nodes (0): 

### Community 405 - "Community 405"
Cohesion: 1.0
Nodes (0): 

### Community 406 - "Community 406"
Cohesion: 1.0
Nodes (0): 

### Community 407 - "Community 407"
Cohesion: 1.0
Nodes (0): 

### Community 408 - "Community 408"
Cohesion: 1.0
Nodes (0): 

### Community 409 - "Community 409"
Cohesion: 1.0
Nodes (0): 

### Community 410 - "Community 410"
Cohesion: 1.0
Nodes (0): 

### Community 411 - "Community 411"
Cohesion: 1.0
Nodes (0): 

### Community 412 - "Community 412"
Cohesion: 1.0
Nodes (0): 

### Community 413 - "Community 413"
Cohesion: 1.0
Nodes (0): 

### Community 414 - "Community 414"
Cohesion: 1.0
Nodes (0): 

### Community 415 - "Community 415"
Cohesion: 1.0
Nodes (0): 

### Community 416 - "Community 416"
Cohesion: 1.0
Nodes (2): annotated_C2E20, Annotated Transcript: C2E20

### Community 417 - "Community 417"
Cohesion: 1.0
Nodes (0): 

### Community 418 - "Community 418"
Cohesion: 1.0
Nodes (0): 

### Community 419 - "Community 419"
Cohesion: 1.0
Nodes (0): 

### Community 420 - "Community 420"
Cohesion: 1.0
Nodes (0): 

### Community 421 - "Community 421"
Cohesion: 1.0
Nodes (0): 

### Community 422 - "Community 422"
Cohesion: 1.0
Nodes (0): 

### Community 423 - "Community 423"
Cohesion: 1.0
Nodes (0): 

### Community 424 - "Community 424"
Cohesion: 1.0
Nodes (0): 

### Community 425 - "Community 425"
Cohesion: 1.0
Nodes (0): 

### Community 426 - "Community 426"
Cohesion: 1.0
Nodes (0): 

### Community 427 - "Community 427"
Cohesion: 1.0
Nodes (0): 

### Community 428 - "Community 428"
Cohesion: 1.0
Nodes (0): 

### Community 429 - "Community 429"
Cohesion: 1.0
Nodes (0): 

### Community 430 - "Community 430"
Cohesion: 1.0
Nodes (0): 

### Community 431 - "Community 431"
Cohesion: 1.0
Nodes (0): 

### Community 432 - "Community 432"
Cohesion: 1.0
Nodes (0): 

### Community 433 - "Community 433"
Cohesion: 1.0
Nodes (0): 

### Community 434 - "Community 434"
Cohesion: 1.0
Nodes (0): 

### Community 435 - "Community 435"
Cohesion: 1.0
Nodes (0): 

### Community 436 - "Community 436"
Cohesion: 1.0
Nodes (0): 

### Community 437 - "Community 437"
Cohesion: 1.0
Nodes (0): 

### Community 438 - "Community 438"
Cohesion: 1.0
Nodes (0): 

### Community 439 - "Community 439"
Cohesion: 1.0
Nodes (0): 

### Community 440 - "Community 440"
Cohesion: 1.0
Nodes (0): 

### Community 441 - "Community 441"
Cohesion: 1.0
Nodes (0): 

### Community 442 - "Community 442"
Cohesion: 1.0
Nodes (0): 

### Community 443 - "Community 443"
Cohesion: 1.0
Nodes (0): 

### Community 444 - "Community 444"
Cohesion: 1.0
Nodes (0): 

### Community 445 - "Community 445"
Cohesion: 1.0
Nodes (0): 

### Community 446 - "Community 446"
Cohesion: 1.0
Nodes (0): 

### Community 447 - "Community 447"
Cohesion: 1.0
Nodes (0): 

### Community 448 - "Community 448"
Cohesion: 1.0
Nodes (0): 

### Community 449 - "Community 449"
Cohesion: 1.0
Nodes (0): 

### Community 450 - "Community 450"
Cohesion: 1.0
Nodes (0): 

### Community 451 - "Community 451"
Cohesion: 1.0
Nodes (0): 

### Community 452 - "Community 452"
Cohesion: 1.0
Nodes (0): 

### Community 453 - "Community 453"
Cohesion: 1.0
Nodes (0): 

### Community 454 - "Community 454"
Cohesion: 1.0
Nodes (0): 

### Community 455 - "Community 455"
Cohesion: 1.0
Nodes (0): 

### Community 456 - "Community 456"
Cohesion: 1.0
Nodes (0): 

### Community 457 - "Community 457"
Cohesion: 1.0
Nodes (0): 

### Community 458 - "Community 458"
Cohesion: 1.0
Nodes (0): 

### Community 459 - "Community 459"
Cohesion: 1.0
Nodes (0): 

### Community 460 - "Community 460"
Cohesion: 1.0
Nodes (0): 

### Community 461 - "Community 461"
Cohesion: 1.0
Nodes (0): 

### Community 462 - "Community 462"
Cohesion: 1.0
Nodes (0): 

### Community 463 - "Community 463"
Cohesion: 1.0
Nodes (0): 

### Community 464 - "Community 464"
Cohesion: 1.0
Nodes (0): 

### Community 465 - "Community 465"
Cohesion: 1.0
Nodes (0): 

### Community 466 - "Community 466"
Cohesion: 1.0
Nodes (0): 

### Community 467 - "Community 467"
Cohesion: 1.0
Nodes (0): 

### Community 468 - "Community 468"
Cohesion: 1.0
Nodes (0): 

### Community 469 - "Community 469"
Cohesion: 1.0
Nodes (0): 

### Community 470 - "Community 470"
Cohesion: 1.0
Nodes (0): 

### Community 471 - "Community 471"
Cohesion: 1.0
Nodes (0): 

### Community 472 - "Community 472"
Cohesion: 1.0
Nodes (0): 

### Community 473 - "Community 473"
Cohesion: 1.0
Nodes (0): 

### Community 474 - "Community 474"
Cohesion: 1.0
Nodes (0): 

### Community 475 - "Community 475"
Cohesion: 1.0
Nodes (0): 

### Community 476 - "Community 476"
Cohesion: 1.0
Nodes (0): 

### Community 477 - "Community 477"
Cohesion: 1.0
Nodes (0): 

### Community 478 - "Community 478"
Cohesion: 1.0
Nodes (0): 

### Community 479 - "Community 479"
Cohesion: 1.0
Nodes (0): 

### Community 480 - "Community 480"
Cohesion: 1.0
Nodes (0): 

### Community 481 - "Community 481"
Cohesion: 1.0
Nodes (0): 

### Community 482 - "Community 482"
Cohesion: 1.0
Nodes (0): 

### Community 483 - "Community 483"
Cohesion: 1.0
Nodes (0): 

### Community 484 - "Community 484"
Cohesion: 1.0
Nodes (1): annotated_C2E20

### Community 485 - "Community 485"
Cohesion: 1.0
Nodes (1): g_1013534817155027077__c_campaign_alpha__s_4316952d-ab65-4ff1-a080-5852e9e4c609-recap-final-balanced

### Community 486 - "Community 486"
Cohesion: 1.0
Nodes (1): g_1013534817155027077__c_campaign_alpha__s_a11a4384-5e26-4784-aea5-3212cb412636-recap-final-balanced

### Community 487 - "Community 487"
Cohesion: 1.0
Nodes (1): session-C2E20-recap-final-balanced

### Community 488 - "Community 488"
Cohesion: 1.0
Nodes (1): session-C2E21-recap-final-balanced

### Community 489 - "Community 489"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_default__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-balanced

### Community 490 - "Community 490"
Cohesion: 1.0
Nodes (1): g_823798700232015886__c_default__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-balanced

### Community 491 - "Community 491"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_0e3bd4b7-03c9-4833-8381-61cea40b3783-recap-final-balanced

### Community 492 - "Community 492"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_44be0d4e-f024-4c55-aa81-80a90ba94ec0-recap-final-balanced

### Community 493 - "Community 493"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_44be0d4e-f024-4c55-aa81-80a90ba94ec0-recap-final-concise

### Community 494 - "Community 494"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_44be0d4e-f024-4c55-aa81-80a90ba94ec0-recap-final-detailed

### Community 495 - "Community 495"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_870ded58-1400-4406-bf0a-d50380072b39-recap-final-balanced

### Community 496 - "Community 496"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_870ded58-1400-4406-bf0a-d50380072b39-recap-final-concise

### Community 497 - "Community 497"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_870ded58-1400-4406-bf0a-d50380072b39-recap-final-detailed

### Community 498 - "Community 498"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-balanced

### Community 499 - "Community 499"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-concise

### Community 500 - "Community 500"
Cohesion: 1.0
Nodes (1): g_823798700232015882__c_homebrew_campaign_2__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-detailed

### Community 501 - "Community 501"
Cohesion: 1.0
Nodes (1): g_823798700232015886__c_homebrew_campaign_2__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-balanced

### Community 502 - "Community 502"
Cohesion: 1.0
Nodes (1): g_823798700232015886__c_homebrew_campaign_2__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-concise

### Community 503 - "Community 503"
Cohesion: 1.0
Nodes (1): g_823798700232015886__c_homebrew_campaign_2__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-detailed

### Community 504 - "Community 504"
Cohesion: 1.0
Nodes (1): megameecap_C2E20__final_balanced

### Community 505 - "Community 505"
Cohesion: 1.0
Nodes (1): megameecap_C2E20__final_detailed

### Community 506 - "Community 506"
Cohesion: 1.0
Nodes (1): session-C2E20-recap-final-balanced

### Community 507 - "Community 507"
Cohesion: 1.0
Nodes (1): session-C2E21-recap-final-balanced

### Community 508 - "Community 508"
Cohesion: 1.0
Nodes (1): session-C2E21-megameecap-base

### Community 509 - "Community 509"
Cohesion: 1.0
Nodes (1): session-C2E21-megameecap-chunk-0001-c267452e-f003-49c1-a916-4d60abbdf35b-e4b431b8-e870-4854-98b7-ad5d0089dae0-megameecap-chunk-v1

### Community 510 - "Community 510"
Cohesion: 1.0
Nodes (1): session-C2E21-recap-final-balanced

### Community 511 - "Community 511"
Cohesion: 1.0
Nodes (1): megameecap_PandaE1__final_balanced

### Community 512 - "Community 512"
Cohesion: 1.0
Nodes (1): megameecap_PandaE1__final_concise

### Community 513 - "Community 513"
Cohesion: 1.0
Nodes (1): g_1482201450028470403__c_test_campaign_3172026__s_62c312d3-5172-48e8-96c4-3e95cae44fcb-recap-final-balanced

### Community 514 - "Community 514"
Cohesion: 1.0
Nodes (1): g_1482201450028470403__c_test_campaign_3172026__s_62c312d3-5172-48e8-96c4-3e95cae44fcb-recap-final-concise

### Community 515 - "Community 515"
Cohesion: 1.0
Nodes (1): g_1482201450028470403__c_test_campaign_3172026__s_62c312d3-5172-48e8-96c4-3e95cae44fcb-recap-final-detailed

### Community 516 - "Community 516"
Cohesion: 1.0
Nodes (1): g_1482201450028470403__c_test_campaign_3172026__s_995ae60b-bf8a-44e1-9081-be22c9892f4a-recap-final-balanced

### Community 517 - "Community 517"
Cohesion: 1.0
Nodes (1): g_1482201450028470403__c_test_campaign_3172026__s_995ae60b-bf8a-44e1-9081-be22c9892f4a-recap-final-concise

### Community 518 - "Community 518"
Cohesion: 1.0
Nodes (1): g_1482201450028470403__c_test_campaign_3172026__s_995ae60b-bf8a-44e1-9081-be22c9892f4a-recap-final-detailed

### Community 519 - "Community 519"
Cohesion: 1.0
Nodes (1): events_C2E1

### Community 520 - "Community 520"
Cohesion: 1.0
Nodes (1): events_C2E16

### Community 521 - "Community 521"
Cohesion: 1.0
Nodes (1): events_C2E18

### Community 522 - "Community 522"
Cohesion: 1.0
Nodes (1): events_C2E19

### Community 523 - "Community 523"
Cohesion: 1.0
Nodes (1): events_C2E20

### Community 524 - "Community 524"
Cohesion: 1.0
Nodes (1): events_C2E3

### Community 525 - "Community 525"
Cohesion: 1.0
Nodes (1): events_C2E6

### Community 526 - "Community 526"
Cohesion: 1.0
Nodes (1): meecap_C2E1

### Community 527 - "Community 527"
Cohesion: 1.0
Nodes (1): meecap_C2E10

### Community 528 - "Community 528"
Cohesion: 1.0
Nodes (1): meecap_C2E11

### Community 529 - "Community 529"
Cohesion: 1.0
Nodes (1): meecap_C2E12

### Community 530 - "Community 530"
Cohesion: 1.0
Nodes (1): meecap_C2E13

### Community 531 - "Community 531"
Cohesion: 1.0
Nodes (1): meecap_C2E14

### Community 532 - "Community 532"
Cohesion: 1.0
Nodes (1): meecap_C2E15

### Community 533 - "Community 533"
Cohesion: 1.0
Nodes (1): meecap_C2E16

### Community 534 - "Community 534"
Cohesion: 1.0
Nodes (1): meecap_C2E17

### Community 535 - "Community 535"
Cohesion: 1.0
Nodes (1): meecap_C2E18

### Community 536 - "Community 536"
Cohesion: 1.0
Nodes (1): meecap_C2E19

### Community 537 - "Community 537"
Cohesion: 1.0
Nodes (1): meecap_C2E2

### Community 538 - "Community 538"
Cohesion: 1.0
Nodes (1): meecap_C2E3

### Community 539 - "Community 539"
Cohesion: 1.0
Nodes (1): meecap_C2E4

### Community 540 - "Community 540"
Cohesion: 1.0
Nodes (1): meecap_C2E5

### Community 541 - "Community 541"
Cohesion: 1.0
Nodes (1): meecap_C2E6

### Community 542 - "Community 542"
Cohesion: 1.0
Nodes (1): meecap_C2E7

### Community 543 - "Community 543"
Cohesion: 1.0
Nodes (1): meecap_C2E8

### Community 544 - "Community 544"
Cohesion: 1.0
Nodes (1): meecap_C2E9

### Community 545 - "Community 545"
Cohesion: 1.0
Nodes (1): meecap_C2E1

### Community 546 - "Community 546"
Cohesion: 1.0
Nodes (1): meecap_C2E10

### Community 547 - "Community 547"
Cohesion: 1.0
Nodes (1): meecap_C2E11

### Community 548 - "Community 548"
Cohesion: 1.0
Nodes (1): meecap_C2E12

### Community 549 - "Community 549"
Cohesion: 1.0
Nodes (1): meecap_C2E13

### Community 550 - "Community 550"
Cohesion: 1.0
Nodes (1): meecap_C2E14

### Community 551 - "Community 551"
Cohesion: 1.0
Nodes (1): meecap_C2E15

### Community 552 - "Community 552"
Cohesion: 1.0
Nodes (1): meecap_C2E16

### Community 553 - "Community 553"
Cohesion: 1.0
Nodes (1): meecap_C2E17

### Community 554 - "Community 554"
Cohesion: 1.0
Nodes (1): meecap_C2E18

### Community 555 - "Community 555"
Cohesion: 1.0
Nodes (1): meecap_C2E19

### Community 556 - "Community 556"
Cohesion: 1.0
Nodes (1): meecap_C2E2

### Community 557 - "Community 557"
Cohesion: 1.0
Nodes (1): meecap_C2E20

### Community 558 - "Community 558"
Cohesion: 1.0
Nodes (1): meecap_C2E3

### Community 559 - "Community 559"
Cohesion: 1.0
Nodes (1): meecap_C2E4

### Community 560 - "Community 560"
Cohesion: 1.0
Nodes (1): meecap_C2E5

### Community 561 - "Community 561"
Cohesion: 1.0
Nodes (1): meecap_C2E6

### Community 562 - "Community 562"
Cohesion: 1.0
Nodes (1): meecap_C2E7

### Community 563 - "Community 563"
Cohesion: 1.0
Nodes (1): meecap_C2E8

### Community 564 - "Community 564"
Cohesion: 1.0
Nodes (1): meecap_C2E9

### Community 565 - "Community 565"
Cohesion: 1.0
Nodes (1): session-c2e01-scenes

### Community 566 - "Community 566"
Cohesion: 1.0
Nodes (1): protected-paths

### Community 567 - "Community 567"
Cohesion: 1.0
Nodes (0): 

### Community 568 - "Community 568"
Cohesion: 1.0
Nodes (0): 

### Community 569 - "Community 569"
Cohesion: 1.0
Nodes (0): 

### Community 570 - "Community 570"
Cohesion: 1.0
Nodes (0): 

### Community 571 - "Community 571"
Cohesion: 1.0
Nodes (0): 

### Community 572 - "Community 572"
Cohesion: 1.0
Nodes (0): 

### Community 573 - "Community 573"
Cohesion: 1.0
Nodes (0): 

## Knowledge Gaps
- **1950 isolated node(s):** `FakeConnection`, `Changelog`, `Version Canon`, `v1.6.0 - 2026-03-17`, `Doc Hardening & Repo Cleanup Sprint` (+1945 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 323`** (2 nodes): `not-found.tsx`, `NotFound()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 324`** (2 nodes): `visualProjector.test.ts`, `buildProtoStar()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 325`** (2 nodes): `isSetupPhase.ts`, `isAwakeningSetupWritable()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 326`** (2 nodes): `commitSetFlag.ts`, `handleSetFlagCommit()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 327`** (2 nodes): `commitSetGuildConfig.ts`, `handleSetGuildConfigCommit()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 328`** (2 nodes): `commitWriteMemory.ts`, `handleWriteMemoryCommit()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 329`** (2 nodes): `commitActions.test.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 330`** (2 nodes): `registryBuilderPromptResume.test.ts`, `getRenderer()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 331`** (2 nodes): `defaultCampaign.ts`, `getDefaultCampaignSlug()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 332`** (2 nodes): `ensureGuildSetup.ts`, `ensureGuildSetup()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 333`** (2 nodes): `detectRoll.ts`, `detectRollType()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 334`** (2 nodes): `propagateInternalStrength.ts`, `propagateInternalStrength()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 335`** (2 nodes): `singletons.ts`, `extractSingletonsFromKernelOutput()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 336`** (2 nodes): `getCausalEligibilityMasks.ts`, `getCausalEligibilityMasks()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 337`** (2 nodes): `redact.ts`, `redactConfigSnapshot()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 338`** (2 nodes): `shapeEventsArtifact.ts`, `shapeEventsArtifact()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 339`** (2 nodes): `validateEventSpans.ts`, `validateEventSpans()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 340`** (2 nodes): `atomicWrite.ts`, `writeFileAtomic()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 341`** (2 nodes): `scaffoldJoin.ts`, `applyLabels()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 342`** (2 nodes): `speakerSanitizer.ts`, `getSanitizedSpeakerName()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 343`** (2 nodes): `system.ts`, `logSystemEvent()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 344`** (2 nodes): `buildEligibleExcerpt.ts`, `buildEligibleExcerpt()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 345`** (2 nodes): `awakeningStateRepo.test.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 346`** (2 nodes): `promptPolicy.ts`, `shouldInjectIdentityContext()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 347`** (2 nodes): `nickname.ts`, `setBotNicknameForPersona()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 348`** (2 nodes): `triggers.ts`, `isAddressed()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 349`** (2 nodes): `primeAdapter.ts`, `callPrime()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 350`** (2 nodes): `primeRouter.ts`, `routeToPrime()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 351`** (2 nodes): `buildConvoTailContext.ts`, `buildConvoTailContext()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 352`** (2 nodes): `buildMemoryContext.ts`, `buildMemoryContext()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 353`** (2 nodes): `loadMeepoContextSnapshot.ts`, `loadMeepoContextSnapshot()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 354`** (2 nodes): `extractRegistryMatches.ts`, `extractRegistryMatches()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 355`** (2 nodes): `runtimeContextBanner.ts`, `logRuntimeContextBanner()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 356`** (2 nodes): `textReplyPolicy.ts`, `shouldAllowConversationalTextOutput()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 357`** (2 nodes): `isElevated.ts`, `isElevated()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 358`** (2 nodes): `sessionRecovery.ts`, `recoverInterruptedSessions()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 359`** (2 nodes): `classifyLineKind.ts`, `classifyLineKind()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 360`** (2 nodes): `getSilverEligibilityMasks.ts`, `getSilverEligibilityMasks()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 361`** (2 nodes): `test-artifact-naming-fallback.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 362`** (2 nodes): `test-campaign-db-isolation.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 363`** (2 nodes): `test-campaign-fallback-log-dedupe.ts`, `getLogDedupeHelpers()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 364`** (2 nodes): `test-campaign-scope-foundations.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 365`** (2 nodes): `test-db-bootstrap-legacy-index-compat.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 366`** (2 nodes): `test-env-policy.ts`, `makeTempRepo()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 367`** (2 nodes): `test-guild-mapping-auto-create.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 368`** (2 nodes): `test-guild-seen-discord-users.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 369`** (2 nodes): `test-intent-graph-mini.ts`, `isDm()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 370`** (2 nodes): `test-lab-session-resolve.ts`, `createDb()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 371`** (2 nodes): `test-lab-wake.ts`, `buildSession()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 372`** (2 nodes): `test-ledger-narrative-weight.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 373`** (2 nodes): `test-meepo-auto-sleep.ts`, `insertActiveNpc()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 374`** (2 nodes): `test-meepo-context-mini-first.ts`, `createDb()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 375`** (2 nodes): `test-meepo-context-snapshot.ts`, `createDb()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 376`** (2 nodes): `test-meepo-context-worker.ts`, `createDb()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 377`** (2 nodes): `test-meepo-voice-boundary.ts`, `scanFile()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 378`** (2 nodes): `test-meta-meepo-voice-contract.ts`, `extractHeaders()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 379`** (2 nodes): `test-persona-canon-mode-switch.ts`, `stubCoreEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 380`** (2 nodes): `test-provider-adapters.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 381`** (2 nodes): `test-provider-config-foundations.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 382`** (2 nodes): `test-receiver-canon-dm-firewall.ts`, `processVoice()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 383`** (2 nodes): `test-receiver-gating.ts`, `configureEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 384`** (2 nodes): `test-receiver-rejected-path.ts`, `configureEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 385`** (2 nodes): `test-receiver-stop-phrase-bypass.ts`, `configureEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 386`** (2 nodes): `test-retrieval-dedupe.ts`, `createTestDb()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 387`** (2 nodes): `test-session-status-invariants.ts`, `createDb()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 388`** (2 nodes): `test-sessions-view-transcript-auto-cache.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 389`** (2 nodes): `test-silver-seq-metrics-contract.ts`, `buildFixtureLines()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 390`** (2 nodes): `test-stt-prompt-refresh.ts`, `createActionDb()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 391`** (2 nodes): `test-transcript-system-isolation.ts`, `configureEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 392`** (2 nodes): `test-voice-playback-controller.ts`, `configureEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 393`** (2 nodes): `test-web-provider-settings.ts`, `configureHermeticEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 394`** (2 nodes): `test-command-manifests-phase1a.ts`, `stubCoreEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 395`** (2 nodes): `test-lab-gating.ts`, `stubCoreEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 396`** (2 nodes): `io.test.ts`, `loadIo()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 397`** (2 nodes): `orchestrator.test.ts`, `makeLines()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 398`** (2 nodes): `segmenter.test.ts`, `makeLines()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 399`** (2 nodes): `test-scan-names.ts`, `makeRegistry()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 400`** (2 nodes): `next-auth-discord.ts`, `DiscordProvider()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 401`** (2 nodes): `next-headers.ts`, `headers()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 402`** (2 nodes): `next-link.ts`, `Link()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 403`** (2 nodes): `test-voice-interrupt.ts`, `configureEnv()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 404`** (2 nodes): `doctor.ts`, `main()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 405`** (2 nodes): `persistIntentGraph.ts`, `persistIntentGraph()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 406`** (2 nodes): `segmenter.ts`, `segmentTranscriptLines()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 407`** (2 nodes): `finalBalancedPrompt.ts`, `buildFinalBalancedPrompt()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 408`** (2 nodes): `finalConcisePrompt.ts`, `buildFinalConcisePrompt()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 409`** (2 nodes): `finalDetailedPrompt.ts`, `buildFinalDetailedPrompt()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 410`** (2 nodes): `segmentPrompt.ts`, `buildSegmentPrompt()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 411`** (2 nodes): `cleanup-canonical-aliases.ts`, `cleanupCanonicalAliases()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 412`** (2 nodes): `slugify.ts`, `slugify()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 413`** (2 nodes): `timestamps.ts`, `getTodayAtNinePmEtUnixSeconds()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 414`** (2 nodes): `normalize.ts`, `normalizeTranscript()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 415`** (2 nodes): `wav.ts`, `pcmToWav()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 416`** (2 nodes): `annotated_C2E20`, `Annotated Transcript: C2E20`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 417`** (1 nodes): `eslint.config.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 418`** (1 nodes): `vitest.config.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 419`** (1 nodes): `next-env.d.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 420`** (1 nodes): `session-rail.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 421`** (1 nodes): `apiTypes.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 422`** (1 nodes): `SkyModel.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 423`** (1 nodes): `authOriginGuard.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 424`** (1 nodes): `next-auth.d.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 425`** (1 nodes): `choicePrompt.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 426`** (1 nodes): `roleSelectPrompt.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 427`** (1 nodes): `awakenKeys.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 428`** (1 nodes): `cycleTypes.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 429`** (1 nodes): `hierarchyTypes.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 430`** (1 nodes): `deploy-dev.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 431`** (1 nodes): `goldmem.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 432`** (1 nodes): `ping.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 433`** (1 nodes): `scaffoldTypes.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 434`** (1 nodes): `promptBundleTypes.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 435`** (1 nodes): `providerTypes.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 436`** (1 nodes): `knowledge.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 437`** (1 nodes): `metaMeepo.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 438`** (1 nodes): `rei.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 439`** (1 nodes): `xoblob.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 440`** (1 nodes): `loader.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 441`** (1 nodes): `setup.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 442`** (1 nodes): `test-always-tier.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 443`** (1 nodes): `test-awaken-continue-custom-id.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 444`** (1 nodes): `test-deploy-commands-env.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 445`** (1 nodes): `test-detect-roll.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 446`** (1 nodes): `test-elevated-access.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 447`** (1 nodes): `test-lab-autocomplete-routing.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 448`** (1 nodes): `test-lab-gating-contract.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 449`** (1 nodes): `test-megameecap-context-bounds.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 450`** (1 nodes): `test-no-direct-meepomind-access.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 451`** (1 nodes): `test-normalize.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 452`** (1 nodes): `test-prompt-bundle-includes-retrieval.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 453`** (1 nodes): `test-prompts-canon-rail.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 454`** (1 nodes): `test-recall-safety.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 455`** (1 nodes): `test-retrieval-fallback.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 456`** (1 nodes): `test-runtime-scope-helpers.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 457`** (1 nodes): `test-session-boot-reconcile.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 458`** (1 nodes): `test-speaker-label.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 459`** (1 nodes): `test-stopline-active-session-boundary.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 460`** (1 nodes): `test-stopline-no-getdb-runtime.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 461`** (1 nodes): `test-stopline-observability-runtime.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 462`** (1 nodes): `test-stopline-recap-service-boundary.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 463`** (1 nodes): `test-stopline-runtime-scope-fallbacks.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 464`** (1 nodes): `test-stt-openai-prompt-forwarding.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 465`** (1 nodes): `test-text-reply-policy.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 466`** (1 nodes): `test-transcript-bronze-view-contract.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 467`** (1 nodes): `test-user-facing-error-formatter.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 468`** (1 nodes): `test-lab-dev-user-gating.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 469`** (1 nodes): `contextCarry.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 470`** (1 nodes): `prompts.final.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 471`** (1 nodes): `prompts.segment.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 472`** (1 nodes): `test-review-names.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 473`** (1 nodes): `test-meepo-golden-path-v11.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 474`** (1 nodes): `show-ooc-cache.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 475`** (1 nodes): `stopline-active-session-boundary.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 476`** (1 nodes): `stopline-no-getdb-runtime.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 477`** (1 nodes): `stopline-no-raw-env.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 478`** (1 nodes): `stopline-observability-runtime.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 479`** (1 nodes): `stopline-protected-files.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 480`** (1 nodes): `stopline-recap-service-boundary.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 481`** (1 nodes): `stopline-repo-hygiene.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 482`** (1 nodes): `stopline-runtime-scope-fallbacks.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 483`** (1 nodes): `write-repo-skeleton.ps1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 484`** (1 nodes): `annotated_C2E20`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 485`** (1 nodes): `g_1013534817155027077__c_campaign_alpha__s_4316952d-ab65-4ff1-a080-5852e9e4c609-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 486`** (1 nodes): `g_1013534817155027077__c_campaign_alpha__s_a11a4384-5e26-4784-aea5-3212cb412636-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 487`** (1 nodes): `session-C2E20-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 488`** (1 nodes): `session-C2E21-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 489`** (1 nodes): `g_823798700232015882__c_default__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 490`** (1 nodes): `g_823798700232015886__c_default__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 491`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_0e3bd4b7-03c9-4833-8381-61cea40b3783-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 492`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_44be0d4e-f024-4c55-aa81-80a90ba94ec0-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 493`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_44be0d4e-f024-4c55-aa81-80a90ba94ec0-recap-final-concise`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 494`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_44be0d4e-f024-4c55-aa81-80a90ba94ec0-recap-final-detailed`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 495`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_870ded58-1400-4406-bf0a-d50380072b39-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 496`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_870ded58-1400-4406-bf0a-d50380072b39-recap-final-concise`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 497`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_870ded58-1400-4406-bf0a-d50380072b39-recap-final-detailed`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 498`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 499`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-concise`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 500`** (1 nodes): `g_823798700232015882__c_homebrew_campaign_2__s_f29e7b96-8518-4451-8727-927ac2c6336b-recap-final-detailed`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 501`** (1 nodes): `g_823798700232015886__c_homebrew_campaign_2__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 502`** (1 nodes): `g_823798700232015886__c_homebrew_campaign_2__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-concise`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 503`** (1 nodes): `g_823798700232015886__c_homebrew_campaign_2__s_0097047f-eec8-4927-8d94-d17288ab70e0-recap-final-detailed`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 504`** (1 nodes): `megameecap_C2E20__final_balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 505`** (1 nodes): `megameecap_C2E20__final_detailed`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 506`** (1 nodes): `session-C2E20-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 507`** (1 nodes): `session-C2E21-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 508`** (1 nodes): `session-C2E21-megameecap-base`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 509`** (1 nodes): `session-C2E21-megameecap-chunk-0001-c267452e-f003-49c1-a916-4d60abbdf35b-e4b431b8-e870-4854-98b7-ad5d0089dae0-megameecap-chunk-v1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 510`** (1 nodes): `session-C2E21-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 511`** (1 nodes): `megameecap_PandaE1__final_balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 512`** (1 nodes): `megameecap_PandaE1__final_concise`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 513`** (1 nodes): `g_1482201450028470403__c_test_campaign_3172026__s_62c312d3-5172-48e8-96c4-3e95cae44fcb-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 514`** (1 nodes): `g_1482201450028470403__c_test_campaign_3172026__s_62c312d3-5172-48e8-96c4-3e95cae44fcb-recap-final-concise`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 515`** (1 nodes): `g_1482201450028470403__c_test_campaign_3172026__s_62c312d3-5172-48e8-96c4-3e95cae44fcb-recap-final-detailed`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 516`** (1 nodes): `g_1482201450028470403__c_test_campaign_3172026__s_995ae60b-bf8a-44e1-9081-be22c9892f4a-recap-final-balanced`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 517`** (1 nodes): `g_1482201450028470403__c_test_campaign_3172026__s_995ae60b-bf8a-44e1-9081-be22c9892f4a-recap-final-concise`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 518`** (1 nodes): `g_1482201450028470403__c_test_campaign_3172026__s_995ae60b-bf8a-44e1-9081-be22c9892f4a-recap-final-detailed`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 519`** (1 nodes): `events_C2E1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 520`** (1 nodes): `events_C2E16`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 521`** (1 nodes): `events_C2E18`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 522`** (1 nodes): `events_C2E19`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 523`** (1 nodes): `events_C2E20`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 524`** (1 nodes): `events_C2E3`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 525`** (1 nodes): `events_C2E6`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 526`** (1 nodes): `meecap_C2E1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 527`** (1 nodes): `meecap_C2E10`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 528`** (1 nodes): `meecap_C2E11`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 529`** (1 nodes): `meecap_C2E12`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 530`** (1 nodes): `meecap_C2E13`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 531`** (1 nodes): `meecap_C2E14`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 532`** (1 nodes): `meecap_C2E15`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 533`** (1 nodes): `meecap_C2E16`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 534`** (1 nodes): `meecap_C2E17`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 535`** (1 nodes): `meecap_C2E18`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 536`** (1 nodes): `meecap_C2E19`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 537`** (1 nodes): `meecap_C2E2`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 538`** (1 nodes): `meecap_C2E3`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 539`** (1 nodes): `meecap_C2E4`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 540`** (1 nodes): `meecap_C2E5`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 541`** (1 nodes): `meecap_C2E6`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 542`** (1 nodes): `meecap_C2E7`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 543`** (1 nodes): `meecap_C2E8`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 544`** (1 nodes): `meecap_C2E9`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 545`** (1 nodes): `meecap_C2E1`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 546`** (1 nodes): `meecap_C2E10`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 547`** (1 nodes): `meecap_C2E11`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 548`** (1 nodes): `meecap_C2E12`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 549`** (1 nodes): `meecap_C2E13`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 550`** (1 nodes): `meecap_C2E14`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 551`** (1 nodes): `meecap_C2E15`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 552`** (1 nodes): `meecap_C2E16`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 553`** (1 nodes): `meecap_C2E17`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 554`** (1 nodes): `meecap_C2E18`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 555`** (1 nodes): `meecap_C2E19`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 556`** (1 nodes): `meecap_C2E2`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 557`** (1 nodes): `meecap_C2E20`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 558`** (1 nodes): `meecap_C2E3`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 559`** (1 nodes): `meecap_C2E4`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 560`** (1 nodes): `meecap_C2E5`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 561`** (1 nodes): `meecap_C2E6`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 562`** (1 nodes): `meecap_C2E7`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 563`** (1 nodes): `meecap_C2E8`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 564`** (1 nodes): `meecap_C2E9`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 565`** (1 nodes): `session-c2e01-scenes`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 566`** (1 nodes): `protected-paths`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 567`** (1 nodes): `apple-icon.png`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 568`** (1 nodes): `icon.png`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 569`** (1 nodes): `icon-192.png`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 570`** (1 nodes): `icon-512.png`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 571`** (1 nodes): `icon-v1.png`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 572`** (1 nodes): `danny-icon.png`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 573`** (1 nodes): `proto_base.png`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `RECAP_SURFACE_MAP` connect `MeeCap Worker Pipeline` to `Web App Components`, `Architecture Docs`, `Auth & Web Context`, `Chunkless Links Architecture`, `Handoff Documentation`, `Database Layer`, `Change Summary Docs`, `Archive Store`, `Changelog`, `Community 30`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Why does `README` connect `Chunkless Links Architecture` to `Architecture Docs`, `Causal Debug Engine`, `Logging System`, `Change Summary Docs`, `Chunkless Links Index`, `Overlay System`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `HANDOFF` connect `Handoff Documentation` to `Web App Components`, `MeeCap Fix History`, `Logging System`, `MeeCap Worker Pipeline`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `HANDOFF_V0` (e.g. with `NoopSttProvider` and `DebugSttProvider`) actually correct?**
  _`HANDOFF_V0` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `FakeConnection`, `Changelog`, `Version Canon` to the rest of the system?**
  _1950 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Web App Components` be split into smaller, more focused modules?**
  _Cohesion score 0.01 - nodes in this community are weakly interconnected._
- **Should `Architecture Docs` be split into smaller, more focused modules?**
  _Cohesion score 0.01 - nodes in this community are weakly interconnected._