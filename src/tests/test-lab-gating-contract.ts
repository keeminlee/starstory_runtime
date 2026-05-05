import { afterEach, describe, expect, test, vi } from "vitest";

const accessState = vi.hoisted(() => ({ devUserIds: ["dev-user"] as string[] }));
const overlayRefreshPresenceMock = vi.hoisted(() => vi.fn(() => ({ present: 4, cleared: 2 })));
const setOverlayActiveGuildMock = vi.hoisted(() => vi.fn());

vi.mock("../config/env.js", () => ({
  cfg: {
    logging: { level: "warn", scopes: [], format: "pretty" },
    voice: { debug: false },
    overlay: { port: 7777, voiceChannelId: "voice-1", homeVoiceChannelId: null, extraTokens: [] },
    data: { root: ".", campaignsDir: "campaigns" },
    mode: "ambient",
    access: accessState,
  },
}));

const stubLegacyCommand = {
  data: {
    name: "stub",
    toJSON: () => ({
      name: "stub",
      description: "stub",
      options: [{ type: 1, name: "run", description: "run", options: [] }],
    }),
  },
  execute: vi.fn(async () => {}),
};

vi.mock("../commands/meepoLegacy.js", () => ({ meepo: stubLegacyCommand }));
vi.mock("../commands/starstory.js", () => ({
  executeLabAwakenRespond: vi.fn(async () => {}),
  executeLabDoctor: vi.fn(async () => {}),
  executeLabSleep: vi.fn(async () => {}),
}));
vi.mock("../commands/session.js", () => ({ session: stubLegacyCommand }));
vi.mock("../commands/meeps.js", () => ({ meeps: stubLegacyCommand }));
vi.mock("../commands/missions.js", () => ({ missions: stubLegacyCommand }));
vi.mock("../commands/goldmem.js", () => ({ goldmem: stubLegacyCommand }));
vi.mock("../overlay/server.js", () => ({
  overlayRefreshPresence: overlayRefreshPresenceMock,
  setOverlayActiveGuild: setOverlayActiveGuildMock,
}));
vi.mock("../campaign/guildConfig.js", () => ({
  getGuildDmRoleId: vi.fn(() => null),
  getGuildDmUserId: vi.fn(() => null),
  resolveCampaignSlug: vi.fn(() => "default"),
}));
vi.mock("../db.js", () => ({
  getDbForCampaign: vi.fn(() => ({ prepare: vi.fn() })),
}));

afterEach(() => {
  accessState.devUserIds = ["dev-user"];
  overlayRefreshPresenceMock.mockClear();
  setOverlayActiveGuildMock.mockClear();
  vi.clearAllMocks();
  vi.resetModules();
});

describe("lab gating contract", () => {
  test("/lab execute denies non-dev user", async () => {
    accessState.devUserIds = ["dev-user"];
    const { lab } = await import("../commands/lab.js");
    const reply = vi.fn(async () => {});

    await lab.execute(
      {
        user: { id: "not-dev" },
        options: {
          getSubcommandGroup: () => "actions",
          getSubcommand: () => "tail",
        },
        reply,
      } as any,
      null
    );

    expect(reply).toHaveBeenCalledTimes(1);
    const firstCall = (reply as any).mock?.calls?.[0] as [unknown] | undefined;
    const payload = (firstCall?.[0] ?? {}) as { content?: string; ephemeral?: boolean };
    expect(payload.ephemeral).toBe(true);
    expect(typeof payload.content).toBe("string");
    expect((payload.content ?? "").length).toBeGreaterThan(0);
  });

  test("/lab execute allows dev user through gate", async () => {
    accessState.devUserIds = ["dev-user"];
    const { lab } = await import("../commands/lab.js");
    const reply = vi.fn(async () => {});

    await lab.execute(
      {
        user: { id: "dev-user" },
        options: {
          getSubcommandGroup: () => "unknown",
          getSubcommand: () => "noop",
        },
        reply,
      } as any,
      null
    );

    expect(reply).toHaveBeenCalledWith({
      content: "Unknown /lab family: unknown",
      ephemeral: true,
    });
  });

  test("/lab overlay refreshes presence from the configured voice channel", async () => {
    accessState.devUserIds = ["dev-user"];
    const { lab } = await import("../commands/lab.js");
    const directSubcommands = ((lab.data.toJSON().options ?? []) as any[])
      .filter((option) => option.type === 1)
      .map((option) => option.name);
    expect(directSubcommands).toContain("overlay");

    const reply = vi.fn(async () => {});
    const members = new Map<string, { id: string }>([
      ["user-1", { id: "user-1" }],
      ["rei-bot", { id: "rei-bot" }],
      ["meepo-bot", { id: "meepo-bot" }],
    ]);

    await lab.execute(
      {
        user: { id: "dev-user" },
        guildId: "guild-1",
        client: { user: { id: "meepo-bot" } },
        guild: {
          channels: {
            fetch: vi.fn(async () => ({
              isVoiceBased: () => true,
              members,
            })),
          },
        },
        options: {
          getSubcommandGroup: () => null,
          getSubcommand: () => "overlay",
        },
        reply,
      } as any,
      { guildId: "guild-1" } as any
    );

    expect(overlayRefreshPresenceMock).toHaveBeenCalledTimes(1);
    expect(setOverlayActiveGuildMock).toHaveBeenCalledWith("guild-1");
    const refreshCalls = overlayRefreshPresenceMock.mock.calls as unknown as Array<[Iterable<string>]>;
    const refreshedIds = Array.from(refreshCalls[0]?.[0] ?? []).sort();
    expect(refreshedIds).toEqual(["meepo", "meepo-bot", "rei-bot", "user-1"]);
    expect(reply).toHaveBeenCalledWith({
      content: "Overlay refreshed from configured overlay channel <#voice-1>: present=4, cleared=2.",
      ephemeral: true,
    });
  });
});
