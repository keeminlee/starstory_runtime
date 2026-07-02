# Starstory Loop Lifecycle

> **Version:** v1a alpha
> **Audience:** DM (principal) — internal use only
> **Scope:** One Campaign 2 session through the full plan -> capture -> recap -> plan-next loop

---

## Purpose

The Starstory loop is the core DM workflow: write a session plan in the Forge, play the session, feed the transcript through the bot-web contract, generate a planning-aware recap with divergence detection in the Chronicle, and use those outputs to plan the next session. Proving this loop end-to-end with real Campaign 2 data is the alpha milestone for starstory-platform-v1.

"Proving it" means a real DM can sit down, import existing campaign materials, run one real session through all five stages, and find the recap outputs genuinely useful for next-session prep — not just that the API routes return 200s in a test harness.

---

## Prerequisites

| Requirement | Notes |
|---|---|
| Node 18+ or 20+ | `node --version` to verify |
| `npm install` in `meepo-bot/apps/web/` | Already done if you ran setup |
| `ANTHROPIC_API_KEY` set | Required for recap generation and AI sidecar. Set in `.env.local` or shell env. Without it, recap generator returns a `<failed>` stub and the AI sidecar returns an error. |
| SQLite FTS5 | Built into `better-sqlite3` — no action required |
| `CAMPAIGNS_ROOT` env var | Optional. Defaults to `{cwd}/campaigns`. Set it in `.env.local` if you want campaign files stored elsewhere. |
| `STARSTORY_DB_PATH` env var | Optional. Defaults to `./data/starstory.sqlite` relative to `meepo-bot/` CWD. The bot and web MUST point at the same file. |

Start the dev server:

```bash
cd meepo-bot/apps/web
npm run dev
```

Navigate to `http://localhost:3000`. Sign in via Discord OAuth.

---

## Step 1 — Import Campaign 2

### Naming mismatch (required pre-import rename)

Campaign 2 uses `session_plans/` and `session_recaps/` as its folder names. The Starstory import flow expects `planning/` and `recaps/`. The import endpoint writes files at their relative paths verbatim — importing `session_plans/C2E24/C2E24-25.md` would land it under `{slug}/session_plans/C2E24/C2E24-25.md`, which the Forge and Chronicle cannot find (they look under `planning/` and `recaps/`).

**Before uploading, make a working copy and rename the folders:**

```bash
# In a scratch location — do not modify the canonical D&D Campaign 2 folder
cp -r "D&D Campaign 2" campaign2-import-staging

# Rename to match Starstory conventions
mv campaign2-import-staging/session_plans campaign2-import-staging/planning
mv campaign2-import-staging/session_recaps campaign2-import-staging/recaps
```

Keep the `registry/` and `transcripts/` folders as-is (see notes below).

### Session plan file naming

Inside `session_plans/` (soon `planning/`), Campaign 2 uses episode-numbered subdirectories (`C2E24/`, `C2E25/`). After renaming, those will land under `planning/C2E24/C2E24-25.md` etc. The Forge planning view reads from `planning/session_NN.md` by session number — so the imported files will be visible in the file tree but will NOT be auto-loaded as the session's planning doc.

**Recommended: flatten the relevant session plan into `planning/session_NN.md` before import.** For example, for session 24:

```bash
cp "campaign2-import-staging/planning/C2E24/C2E24-25.md" \
   "campaign2-import-staging/planning/session_24.md"
```

Then upload. The Forge will find `planning/session_24.md` when the session with `session_number=24` is loaded.

### Recap file naming

Campaign 2 recaps use the naming pattern `meecap_C2E*.md` (e.g., `meecap_C2E24.md`). The Chronicle stores recaps as `recaps/session_NN.md`. Importing the meecap files will make them visible in the workspace file tree, but they will NOT be linked to sessions by the recap pipeline (which writes `session_NN.md` and sets `recap_doc_id`).

**Recommended: copy existing recaps into the expected naming before import:**

```bash
cp "campaign2-import-staging/recaps/meecap_C2E24.md" \
   "campaign2-import-staging/recaps/session_24.md"
```

The recap route checks for a `recap_doc_id` on the session row — it is idempotent, so an existing `session_24.md` on disk does not block re-generation. If you want the existing meecap to serve as the recap, you can insert a `documents` row manually (see seed script note in Step 3).

### Entity registry import

Campaign 2 has `registry/NPCS.md`, `registry/PCS.md`, `registry/FACTIONS.md`, `registry/LOCATIONS.md`, and `registry/INDEX.md`. The import flow treats these as regular `.md` files and stores them in the file tree under `{slug}/registry/`. They will NOT be auto-populated into the `entities` table — the Forge entity-tagger creates entities from `@mention` inline UX only.

**Known alpha limitation:** bulk entity seed from registry files is a follow-up item (see Known Alpha Gaps). For the alpha loop, create entities manually as you write or edit the session plan (the `@name` UX will prompt you to create new ones inline with both revealed and hidden descriptions).

### Performing the import

1. Navigate to `/campaigns/new`
2. Click the **Import** tab (or look for the folder-upload panel — it accepts `webkitdirectory`)
3. Select `campaign2-import-staging/` as the folder
4. Enter the campaign name (e.g., "D&D Campaign 2") and submit
5. The campaign is created with you as the founding DM. Planning docs and recap docs land in their respective folders. Registry and other files are stored as raw markdown under their paths.

The import will skip any file that is not `.md` or `.txt` (server-side guard).

---

## Step 2 — Plan a Session

1. Navigate to `/campaigns/{slug}/sessions`
2. Click **+ New Session**. Enter a session number and title (e.g., number=24, title="Chapter 2 Begins — Valcis Arrives").
3. You land in the Forge plan view (DM-only). The planning doc is pre-seeded with a structured template. If `planning/session_24.md` already exists on disk (from your import), it is loaded in place of the blank template.
4. Edit freely in the markdown editor.
5. Use `@name` anywhere in the doc to tag entities. Type the name and pick from the autocomplete. If the entity does not exist yet, select **Create new** — you will be prompted for a revealed description (player-visible) and an optional hidden description (DM-only). Both are stored in the `entities` table.
6. The **AI Sidecar** panel (right side, DM-only) is grounded in the campaign's planning and recap docs with prompt caching on the context block. Ask it questions about the campaign, request event hooks, or have it suggest scene transitions. Requires `ANTHROPIC_API_KEY`.
7. The **Prior Session Insights** panel shows divergence summary and accepted entity updates from the most recent prior completed session — useful context for planning continuity.

---

## Step 3 — Capture (Feed a Transcript)

The Chronicle requires a `transcripts` row in `starstory.sqlite` linked to the session by `session_id`. In a live session, meepo-bot writes this row automatically via Whisper transcription. For the alpha loop with Campaign 2's existing materials, use a manual seed.

### Important: what "transcript" means here

The files in `D&D Campaign 2/transcripts/` are **planning discussion logs** (ChatGPT/Copilot sessions about the campaign), NOT raw play session transcripts. For a real play session transcript, use a recording from the actual table session. The `meecap_C2E*.md` files in `session_recaps/` are already-processed recaps, not raw transcripts.

For the alpha proof-of-life, you can use any plain-text capture of a session as the transcript input — even a rough notes file or the raw transcript from a recording.

### Manual seed via Node REPL

The bot-side `writeTranscript` function in `meepo-bot/src/io/starstory-contract.ts` writes directly to `starstory.sqlite`. You need the `session_id` UUID from the database (visible in the URL after creating the session: `/campaigns/{slug}/sessions/{session_id}`).

```bash
cd meepo-bot

# Start a Node REPL with ts-node or esbuild-register
node -r esbuild-register/dist/cjs -e "
const { writeTranscript } = require('./src/io/starstory-contract.ts');
const id = writeTranscript({
  id: undefined,           // auto-generated
  sessionId: 'PASTE-SESSION-UUID-HERE',
  rawText: require('fs').readFileSync('./path/to/transcript.txt', 'utf8'),
  speakerSegments: null,
  startedAt: null,
  endedAt: null,
  source: 'manual',
});
console.log('Inserted transcript:', id);
"
```

Replace `PASTE-SESSION-UUID-HERE` with the session's UUID and `./path/to/transcript.txt` with the transcript file path.

The `STARSTORY_DB_PATH` env var controls which SQLite file is written to. If the web server is running with a custom path, set the same env var here so both point at the same file.

**Note:** A seed helper script (`meepo-bot/scripts/seed-transcript.ts`) is a step-10 follow-up. The REPL approach above is the v1a path.

---

## Step 4 — Generate Recap

Once a transcript row exists for the session, trigger recap generation:

```
POST /api/campaigns/{slug}/sessions/{session_id}/recap
```

This endpoint is DM-only. The easiest way to trigger it in the alpha is via the session view — navigate to `/campaigns/{slug}/sessions/{session_id}` and click the **Generate Recap** button (Chronicle surface).

Alternatively, call it directly:

```bash
curl -X POST \
  -H "Cookie: next-auth.session-token=..." \
  http://localhost:3000/api/campaigns/{slug}/sessions/{session_id}/recap
```

What happens:
1. `readLatestTranscript(sessionId)` — fetches the transcript row just seeded
2. `readMarkdown(slug, 'planning', 'session_NN.md')` — loads the planning doc for normalization context
3. `getSessionEntityList(sessionId)` — fetches entities tagged in this session via `entity_mentions` (falls back to all campaign entities if no mentions exist yet)
4. `generateRecap(...)` — calls Claude Haiku 4.5 with the transcript + planning doc + entity list; returns `recapMarkdown` + `divergence` JSON
5. Writes `recaps/session_NN.md` and `recaps/session_NN.divergence.json` to disk
6. Inserts two `documents` rows and updates `sessions.recap_doc_id`
7. Calls `extractEntityUpdates(...)` — stages entity changes as `entity_updates` rows for DM review (non-blocking: failures are logged but do not fail the request)

**If `ANTHROPIC_API_KEY` is unset:** `generateRecap` falls back to a `<failed>` stub. Set the key before triggering.

The endpoint is **idempotent** — if `recap_doc_id` is already set on the session, it returns the existing doc IDs with `cached: true` without re-calling the LLM.

---

## Step 5 — View the Chronicle

Navigate to `/campaigns/{slug}/sessions/{session_id}/chronicle`.

The Chronicle view shows:
- **Recap** — the generated markdown rendered with entity links (names tagged during planning appear as compendium links for players; DMs see both revealed and hidden descriptions)
- **Divergence report** — structured JSON parsed and rendered as a list of divergence points where session events deviated from the plan. Each item has a type (`event_diverged`, `entity_unmentioned`, `new_entity_appeared`), a description, and a severity.
- **Entity Updates panel** (DM-only) — `entity_updates` rows staged by `extractEntityUpdates`. For each suggested new entity or description update, the DM can **Accept** (writes to `entities` table and creates `entity_mentions`) or **Reject** (marks status `rejected`).

After reviewing the entity updates, accepted entities flow into future sessions' `getSessionEntityList` results, improving normalization quality over time.

---

## Step 6 — Plan the Next Session

1. Navigate back to `/campaigns/{slug}/sessions`
2. Click **+ New Session** for session N+1
3. The Forge plan view opens. The **Prior Session Insights** panel shows the divergence summary and accepted entity updates from session N — this is the feedback loop that closes the plan -> capture -> recap -> plan-next cycle.
4. Write the next session plan, referencing the divergence points and new entity states surfaced in step 5.

The loop is now closed.

---

## Known Alpha Gaps and Follow-ups

The following items are deferred to step 10 (coherence verification pass) or later cycles. None block the core loop.

| ID | Description | Severity |
|---|---|---|
| **DRIFT-1** | `CampaignDashboard.fetchRecentDocs` misses `session_id IS NULL` documents — some imported docs may not appear in the dashboard recent-docs panel | Low |
| **FORGE-TSC-1** | Full `tsc --noEmit` sweep on `meepo-bot/apps/web/` has not been run; type errors may exist in non-critical paths | Low |
| **FORGE-SMOKE-1** | Live `ANTHROPIC_API_KEY`-backed AI sidecar chat stream smoke not yet verified | Low |
| **SEARCH-1** | FTS5 index is not auto-wired into `writeMarkdown`; newly written docs require manual reindex via the search reindex API | Low |
| **SEARCH-3** | Live FTS5 search smoke not yet verified | Low |
| **CHRON-LLM-1** | Live recap-generator + entity-extractor smoke not yet verified (requires API key + real transcript) | Low |
| **TEST-1** | Pre-existing `recapEntityOverlay.test.ts` fixture error — does not affect runtime | Low |
| **9.1 — Naming mismatch** | Campaign 2 uses `session_plans/` + `session_recaps/`; Starstory expects `planning/` + `recaps/`. DM must pre-rename before import (documented above). A future import-time folder-rename option would remove this friction. | Medium |
| **9.2 — Transcript seed script** | No `scripts/seed-transcript.ts` helper exists; the REPL approach above is the v1a path. A small seed script would improve ergonomics. | Low |
| **9.3 — Recap filename linkage** | Existing `meecap_C2E*.md` recaps use a different naming pattern than the generated `session_NN.md` convention. Importing existing recaps does not auto-link them to sessions via `recap_doc_id`. DM must either re-generate (using existing meecap content as the "transcript") or manually insert a `documents` row. | Low |
| **9.4 — Entity registry bulk seed** | Campaign 2 `registry/*.md` files import as raw markdown but do not populate the `entities` table. A bulk seed script from registry markdown would accelerate entity setup. | Medium |
| **9.5 — No real session transcripts in Campaign 2** | The `D&D Campaign 2/transcripts/` folder contains planning discussion logs, not raw play session audio transcripts. The DM needs to source a real session recording or use session notes/rough recap text as the transcript input for the alpha test. | Medium |

---

## Verification Checklist

The following maps step 9 acceptance criteria to how each can be verified:

| AC | Criterion | Verification method | Mode |
|---|---|---|---|
| 1 | Campaign 2 data can be imported | Import the pre-renamed staging folder; confirm `/campaigns/{slug}` loads and the file tree shows planning + recap docs | Live DM action |
| 2 | A session plan can be written/loaded in the Forge | Navigate to `/campaigns/{slug}/sessions/{id}`; confirm planning doc is editable; add `@mention`; save | Live DM action |
| 3 | Transcript can be fed through bot-web contract | Run the Node REPL seed; confirm the `transcripts` table has a row with the correct `session_id`; confirm `readLatestTranscript` returns it (visible in server logs when recap is triggered) | Code-auditable + DM action |
| 4 | Planning-aware recap generated | Trigger POST recap; confirm `recaps/session_NN.md` written to disk and `recap_doc_id` set on session row | Code-auditable path; DM must trigger with API key |
| 5 | Divergence hints identify at least one divergence | View `recaps/session_NN.divergence.json`; confirm at least one item with type + description | Code-auditable path; DM must trigger with API key |
| 6 | Recap visible in Chronicle with entity links | Navigate to `/campaigns/{slug}/sessions/{id}/chronicle`; confirm recap renders with entity names linked | Live DM action |
| 7 | DM can navigate to Forge and plan next session | After Chronicle view, create session N+1; confirm Prior Session Insights panel shows divergence from N | Live DM action |
| 8 | No data loss or corruption | Audited across the code path; no data-destroying bugs found in dry-run; confirmed by live smoke | Code-audited (GREEN); live confirmation pending |
| 9 | Product feels usable for real DM prep | Human-judgment gate — cannot be auto-verified | DM evaluation only |

---

## Appendix: Database and File Layout

```
{STARSTORY_DB_PATH or ./data/starstory.sqlite}
  tables: campaigns, campaign_members, sessions, documents,
          entities, entity_mentions, entity_updates,
          transcripts, session_events, assets, fts_documents

{CAMPAIGNS_ROOT or ./campaigns}/
  {campaign-slug}/
    planning/
      session_01.md
      session_02.md
      ...
    recaps/
      session_01.md
      session_01.divergence.json
      ...
    assets/
      *.png, *.jpg, *.webp
    registry/        <- imported as-is; not DB-linked
    {any other imported subdirs}
```

Campaign 2 staging layout (after pre-import rename):

```
campaign2-import-staging/
  planning/           <- renamed from session_plans/
    C2E24/
      C2E24-25.md
      Valcis.md
    C2E25/
      ...
    session_24.md     <- manual copy for Forge auto-load
    session_25.md
  recaps/             <- renamed from session_recaps/
    meecap_C2E1.md
    ...
    meecap_C2E24.md
    session_24.md     <- manual copy for Chronicle convention
  registry/
    NPCS.md
    PCS.md
    FACTIONS.md
    LOCATIONS.md
    INDEX.md
  transcripts/        <- planning discussion logs; NOT play transcripts
  CAMPAIGN_STRUCTURE.md
```
