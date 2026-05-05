/**
 * Per-(guild, user) overlay alias map.
 *
 * Some overlay tokens are keyed by IDs that don't equal a Discord member ID
 * (e.g. the DM token is keyed by role-id). Presence and speaking events come
 * in by user-id and would otherwise miss those tokens. This map lets the
 * voice-state-update handler register the additional alias IDs once on join,
 * and the receiver's speaking emitter fan-out at emit time without needing
 * Discord client access in the audio hot path.
 *
 * Populated in: bot.ts voiceStateUpdate
 * Consumed in: voice/receiver.ts (speaking) — any other speaking emitter
 *              that needs role-aware fan-out should use emitOverlaySpeakingForUser.
 */

const aliases = new Map<string, Set<string>>();

function key(guildId: string, userId: string): string {
  return `${guildId}:${userId}`;
}

export function setOverlayUserAliases(guildId: string, userId: string, aliasIds: string[]): void {
  const cleaned = new Set<string>();
  for (const id of aliasIds) {
    if (typeof id === "string" && id.trim().length > 0 && id !== userId) {
      cleaned.add(id.trim());
    }
  }
  if (cleaned.size === 0) {
    aliases.delete(key(guildId, userId));
    return;
  }
  aliases.set(key(guildId, userId), cleaned);
}

export function clearOverlayUserAliases(guildId: string, userId: string): void {
  aliases.delete(key(guildId, userId));
}

export function getOverlayUserAliases(guildId: string | null | undefined, userId: string): string[] {
  if (!guildId) return [];
  const set = aliases.get(key(guildId, userId));
  return set ? Array.from(set) : [];
}

/**
 * Register aliases for every member of a voice channel.
 *
 * - DM role-id alias for any member with the DM role (or matching the per-guild
 *   dm_user_id binding).
 * - "meepo" alias for the bot itself.
 *
 * Called from bot ready (snapshot) and from /lab overlay so the fan-out works
 * even when voiceStateUpdate didn't fire (e.g. user already in voice on boot).
 */
export function registerVoiceChannelAliases(args: {
  channel: any;
  guildId: string;
  dmRoleId: string | null | undefined;
  dmUserId: string | null | undefined;
  botUserId: string | null | undefined;
}): void {
  const { channel, guildId, dmRoleId, dmUserId, botUserId } = args;
  if (!channel?.members?.values) return;
  for (const member of channel.members.values()) {
    if (typeof member?.id !== "string") continue;
    const userId = member.id;
    const aliasIds: string[] = [];
    const hasDmRole = !!(dmRoleId && member?.roles?.cache?.has?.(dmRoleId));
    const isDmBound = !!(dmUserId && userId === dmUserId);
    if ((hasDmRole || isDmBound) && dmRoleId) aliasIds.push(dmRoleId);
    if (botUserId && userId === botUserId) aliasIds.push("meepo");
    setOverlayUserAliases(guildId, userId, aliasIds);
  }
}
