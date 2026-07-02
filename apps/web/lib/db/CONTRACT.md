# Starstory SQLite Contract

Shared database used by both the Discord bot (`meepo-bot/src/`) and the web app (`meepo-bot/apps/web/`).
Both processes open the same file — no HTTP bridge, no replication.

---

## Path Convention

| Variable | Value |
|----------|-------|
| Env var | `STARSTORY_DB_PATH` (optional) |
| Default | `./data/starstory.sqlite` relative to process CWD |
| On EC2 | Both `meepo-bot.service` and `meepo-web.service` run from `/opt/meepo-bot/`, so both resolve to `/opt/meepo-bot/data/starstory.sqlite` |
| In tests | Set `STARSTORY_DB_PATH` to a temp path (e.g. `os.tmpdir()/test-starstory.sqlite`) |

Web-side opener: `apps/web/lib/db/index.ts` (`getDb()`).
Bot-side opener: `src/io/starstory-contract.ts` (`getStarDb()` — internal, same pattern).

---

## Tables

### `campaigns` — from `001_starstory_initial.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| name | TEXT NOT NULL | Display name |
| slug | TEXT NOT NULL UNIQUE | URL-safe identifier |
| owner | TEXT NOT NULL | Discord user id |
| created_at | TEXT | ISO-8601, DB default |
| updated_at | TEXT | ISO-8601, DB default |

**Writer:** web (`lib/campaigns/`). **Reader:** web (campaign workspace UI).

---

### `documents` — from `001_starstory_initial.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| session_id | TEXT FK → sessions.id | NULL for campaign-level docs |
| title | TEXT NOT NULL | |
| doc_type | TEXT CHECK IN ('planning','recap') | |
| file_path | TEXT NOT NULL UNIQUE | Relative path under CAMPAIGNS_ROOT |
| created_at | TEXT | ISO-8601, DB default |
| updated_at | TEXT | ISO-8601, DB default |

**Writer:** web (Forge, Chronicle). **Reader:** web (Chronicle, entity ingest stub).

---

### `sessions` — from `001_starstory_initial.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID — also used as FK in transcripts and session_events |
| campaign_id | TEXT FK → campaigns.id | |
| session_number | INTEGER NOT NULL | |
| status | TEXT CHECK IN ('planned','completed') | |
| planning_doc_id | TEXT FK → documents.id | NULL until doc created |
| recap_doc_id | TEXT FK → documents.id | NULL until doc created |
| created_at | TEXT | ISO-8601, DB default |
| updated_at | TEXT | ISO-8601, DB default |

**Writer:** web (campaign workspace). **Reader:** web + bot (contract reads session_id to validate).

---

### `entities` — from `001_starstory_initial.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| campaign_id | TEXT FK → campaigns.id | |
| name | TEXT NOT NULL | |
| type | TEXT CHECK IN ('PC','NPC','location','faction','item') | |
| revealed_description | TEXT | NULL if none |
| hidden_description | TEXT | NULL if none |
| created_at | TEXT | ISO-8601, DB default |
| updated_at | TEXT | ISO-8601, DB default |

**Writer:** web (compendium). **Reader:** web (`lib/chronicle/transcript-ingest.ts` — alpha stub for entity normalization seed).

---

### `transcripts` — from `003_transcript_contract.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | `tr_<timestamp>_<random>` |
| session_id | TEXT FK → sessions.id | |
| raw_text | TEXT NOT NULL | Full Whisper output or uploaded text |
| speaker_segments | TEXT | JSON array of `SpeakerSegment[]`; NULL if no diarization |
| started_at | TEXT | ISO-8601; NULL if unknown |
| ended_at | TEXT | ISO-8601; NULL if unknown |
| source | TEXT CHECK IN ('whisper','upload') | |
| created_at | TEXT | ISO-8601, DB default |

**Writer:** bot (`src/io/starstory-contract.ts` → `writeTranscript()`).
**Reader:** web (`lib/chronicle/transcript-ingest.ts` → `readLatestTranscript()`).

---

### `session_events` — from `003_transcript_contract.sql`

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | `evt_<timestamp>_<random>` |
| session_id | TEXT FK → sessions.id | |
| event_type | TEXT CHECK IN ('session_started','session_ended','transcript_ready') | |
| payload | TEXT | JSON (`SessionEventPayload`); NULL for events with no payload |
| occurred_at | TEXT NOT NULL | ISO-8601; caller-supplied |

**Writer:** bot (`emitSessionEvent()`) for `session_started` / `session_ended`.
**Writer:** web (`markTranscriptReady()`) for `transcript_ready`.
**Reader:** web (Chronicle, step 8 — queries latest event to determine session processing state).

---

## Migration Sequence

| File | Tables added |
|------|-------------|
| `001_starstory_initial.sql` | campaigns, documents, sessions, entities |
| `002_campaign_members.sql` | campaign_members (step 3) |
| `003_transcript_contract.sql` | transcripts, session_events (step 7) |

Migrations run automatically on first `getDb()` call (web) via `lib/db/migrate.ts`.
Bot-side does NOT auto-migrate — it assumes the web process has already run migrations
(or they are run by the web service on startup before the bot emits any events).
