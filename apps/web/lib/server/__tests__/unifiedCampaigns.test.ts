import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Mock the legacy reader before importing the module under test — the unified
// facade imports it transitively. `vi.mock` is hoisted, so the mock factory
// cannot close over a module-level `const`; use `vi.hoisted` to guarantee the
// mock function is declared before hoisting evaluates the factory.
const { legacyCampaignsMock } = vi.hoisted(() => ({
  legacyCampaignsMock: vi.fn(),
}));
vi.mock("@/lib/server/campaignReaders", () => ({
  getWebDashboardModel: legacyCampaignsMock,
}));

import {
  legacyToUnified,
  starstoryToUnified,
  listAllCampaigns,
  getCampaignBySlug,
} from "../unifiedCampaigns";
import { closeDb, getDb } from "@/lib/db/index";
import type { CampaignSummary } from "@/lib/types";

let tempDbPath: string;
const originalDbPath = process.env.STARSTORY_DB_PATH;

beforeEach(() => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "starstory-unified-"));
  tempDbPath = path.join(tmp, "starstory.sqlite");
  process.env.STARSTORY_DB_PATH = tempDbPath;
  legacyCampaignsMock.mockReset();
});

afterEach(() => {
  closeDb();
  if (originalDbPath === undefined) delete process.env.STARSTORY_DB_PATH;
  else process.env.STARSTORY_DB_PATH = originalDbPath;
  try {
    fs.rmSync(path.dirname(tempDbPath), { recursive: true, force: true });
  } catch {
    // Windows sometimes holds the WAL file briefly; best-effort cleanup.
  }
});

function buildLegacy(overrides: Partial<CampaignSummary> = {}): CampaignSummary {
  return {
    slug: "old-slug",
    guildId: "guild-1",
    name: "Legacy Campaign",
    guildName: "My Discord Server",
    guildIconUrl: null,
    description: "from the bot",
    sessionCount: 7,
    lastSessionDate: "2026-04-01T00:00:00.000Z",
    sessions: [],
    type: "user",
    ...overrides,
  };
}

function seedStarstoryCampaign(
  db: ReturnType<typeof getDb>,
  args: {
    id: string;
    slug: string;
    name: string;
    owner: string;
    memberUserId?: string;
  },
) {
  db.prepare(
    "INSERT INTO campaigns (id, name, slug, owner) VALUES (?, ?, ?, ?)",
  ).run(args.id, args.name, args.slug, args.owner);
  db.prepare(
    "INSERT INTO campaign_members (campaign_id, user_id, role) VALUES (?, ?, 'dm')",
  ).run(args.id, args.memberUserId ?? args.owner);
}

describe("legacyToUnified", () => {
  test("maps legacy summary with guild scope into the unified shape", () => {
    const out = legacyToUnified(buildLegacy());
    expect(out.source).toBe("legacy");
    expect(out.slug).toBe("old-slug");
    expect(out.name).toBe("Legacy Campaign");
    expect(out.sessionCount).toBe(7);
    expect(out.lastActivityAt).toBe("2026-04-01T00:00:00.000Z");
    expect(out.guildId).toBe("guild-1");
    expect(out.guildName).toBe("My Discord Server");
    expect(out.href).toBe("/campaigns/old-slug?guild_id=guild-1");
  });

  test("falls back to the slug-only href when guildId is null", () => {
    const out = legacyToUnified(buildLegacy({ guildId: null }));
    expect(out.href).toBe("/campaigns/old-slug");
  });

  test("URL-encodes unusual slugs and guild ids", () => {
    const out = legacyToUnified(
      buildLegacy({ slug: "one two", guildId: "g/1" }),
    );
    expect(out.href).toBe("/campaigns/one%20two?guild_id=g%2F1");
  });
});

describe("starstoryToUnified", () => {
  test("maps a Starstory row into a workspace-targeted unified entry", () => {
    const out = starstoryToUnified(
      {
        id: "c-1",
        slug: "new-slug",
        name: "Starstory Campaign",
        owner: "user-42",
        created_at: "2026-04-14T00:00:00.000Z",
        updated_at: "2026-04-14T10:00:00.000Z",
      },
      3,
      "2026-04-14T09:00:00.000Z",
    );
    expect(out.source).toBe("starstory");
    expect(out.slug).toBe("new-slug");
    expect(out.name).toBe("Starstory Campaign");
    expect(out.sessionCount).toBe(3);
    expect(out.lastActivityAt).toBe("2026-04-14T09:00:00.000Z");
    expect(out.starstoryId).toBe("c-1");
    expect(out.ownerDiscordId).toBe("user-42");
    expect(out.href).toBe("/campaigns/new-slug/workspace");
  });

  test("pluralizes description based on session count", () => {
    const base = {
      id: "c-1",
      slug: "s",
      name: "S",
      owner: "u",
      created_at: "",
      updated_at: "",
    };
    expect(starstoryToUnified(base, 1, null).description).toBe("1 session");
    expect(starstoryToUnified(base, 0, null).description).toBe("0 sessions");
    expect(starstoryToUnified(base, 2, null).description).toBe("2 sessions");
  });
});

describe("listAllCampaigns", () => {
  test("returns Starstory campaigns first, then legacy, scoped by user id", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 7,
      campaignCount: 1,
      wordsRecorded: 0,
      campaigns: [buildLegacy()],
      emptyGuilds: [],
      authState: "ok",
    });

    const db = getDb();
    seedStarstoryCampaign(db, {
      id: "c-1",
      slug: "new-camp",
      name: "Starstory",
      owner: "user-1",
    });

    const result = await listAllCampaigns("user-1");
    expect(result).toHaveLength(2);
    expect(result[0].source).toBe("starstory");
    expect(result[0].slug).toBe("new-camp");
    expect(result[1].source).toBe("legacy");
    expect(result[1].slug).toBe("old-slug");
  });

  test("filters Starstory campaigns to the current user via campaign_members", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [],
      emptyGuilds: [],
      authState: "ok",
    });

    const db = getDb();
    // Campaign that user-1 is a member of
    seedStarstoryCampaign(db, {
      id: "c-1",
      slug: "mine",
      name: "Mine",
      owner: "user-1",
    });
    // Campaign user-1 is NOT a member of
    seedStarstoryCampaign(db, {
      id: "c-2",
      slug: "theirs",
      name: "Theirs",
      owner: "user-2",
      memberUserId: "user-2",
    });

    const result = await listAllCampaigns("user-1");
    expect(result).toHaveLength(1);
    expect(result[0].slug).toBe("mine");
  });

  test("excludes legacy campaigns flagged as type=system", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [
        buildLegacy({ slug: "demo", type: "system" }),
        buildLegacy({ slug: "real", type: "user" }),
      ],
      emptyGuilds: [],
      authState: "ok",
    });

    const result = await listAllCampaigns("user-1");
    expect(result.map((c) => c.slug)).toEqual(["real"]);
  });

  test("returns empty array when user has no campaigns in either source", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [],
      emptyGuilds: [],
      authState: "ok",
    });

    const result = await listAllCampaigns("user-1");
    expect(result).toEqual([]);
  });

  test("skips Starstory side cleanly when userId is null", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [buildLegacy()],
      emptyGuilds: [],
      authState: "unsigned",
    });

    const result = await listAllCampaigns(null);
    expect(result).toHaveLength(1);
    expect(result[0].source).toBe("legacy");
  });

  test("counts Starstory sessions into the unified sessionCount", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [],
      emptyGuilds: [],
      authState: "ok",
    });

    const db = getDb();
    seedStarstoryCampaign(db, {
      id: "c-1",
      slug: "mine",
      name: "Mine",
      owner: "user-1",
    });
    db.prepare(
      "INSERT INTO sessions (id, campaign_id, session_number, status) VALUES ('s1', 'c-1', 1, 'planned')",
    ).run();
    db.prepare(
      "INSERT INTO sessions (id, campaign_id, session_number, status) VALUES ('s2', 'c-1', 2, 'planned')",
    ).run();

    const result = await listAllCampaigns("user-1");
    expect(result[0].sessionCount).toBe(2);
  });
});

describe("getCampaignBySlug", () => {
  test("returns the Starstory campaign when slug resolves there", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [],
      emptyGuilds: [],
      authState: "ok",
    });

    const db = getDb();
    seedStarstoryCampaign(db, {
      id: "c-1",
      slug: "new-camp",
      name: "N",
      owner: "user-1",
    });

    const hit = await getCampaignBySlug("new-camp", "user-1");
    expect(hit?.source).toBe("starstory");
    expect(hit?.href).toBe("/campaigns/new-camp/workspace");
  });

  test("falls through to legacy when slug is not in Starstory", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [buildLegacy({ slug: "only-legacy" })],
      emptyGuilds: [],
      authState: "ok",
    });

    const hit = await getCampaignBySlug("only-legacy", "user-1");
    expect(hit?.source).toBe("legacy");
    expect(hit?.slug).toBe("only-legacy");
  });

  test("returns null when slug is unknown to both sources", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [],
      emptyGuilds: [],
      authState: "ok",
    });

    expect(await getCampaignBySlug("nope", "user-1")).toBeNull();
  });

  test("Starstory wins on slug collision between both sources", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [buildLegacy({ slug: "shared", name: "Legacy Shared" })],
      emptyGuilds: [],
      authState: "ok",
    });

    const db = getDb();
    seedStarstoryCampaign(db, {
      id: "c-1",
      slug: "shared",
      name: "Starstory Shared",
      owner: "user-1",
    });

    const hit = await getCampaignBySlug("shared", "user-1");
    expect(hit?.source).toBe("starstory");
    expect(hit?.name).toBe("Starstory Shared");
  });

  test("Starstory match respects membership — non-member gets legacy fallback", async () => {
    legacyCampaignsMock.mockResolvedValue({
      totalSessions: 0,
      campaignCount: 0,
      wordsRecorded: 0,
      campaigns: [buildLegacy({ slug: "shared" })],
      emptyGuilds: [],
      authState: "ok",
    });

    const db = getDb();
    // Starstory campaign with slug 'shared' but owner + sole member is user-2
    seedStarstoryCampaign(db, {
      id: "c-1",
      slug: "shared",
      name: "Starstory Shared",
      owner: "user-2",
      memberUserId: "user-2",
    });

    // Query as user-1 — should NOT see the Starstory row
    const hit = await getCampaignBySlug("shared", "user-1");
    expect(hit?.source).toBe("legacy");
  });
});
