// Campaign role helpers — pure server-side queries against campaign_members.
// All functions are async to keep the call-site consistent even though
// better-sqlite3 is synchronous underneath.

import { getDb } from "@/lib/db/index";

export type CampaignRole = "dm" | "player";

type MemberRow = {
  role: CampaignRole;
};

/** Returns the role of `userId` in `campaignId`, or null if not a member. */
export async function getRole(
  userId: string,
  campaignId: string,
): Promise<CampaignRole | null> {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT role FROM campaign_members WHERE campaign_id = ? AND user_id = ? LIMIT 1",
    )
    .get(campaignId, userId) as MemberRow | undefined;
  return row?.role ?? null;
}

/** Returns true if `userId` is the DM of `campaignId`. */
export async function isDM(
  userId: string,
  campaignId: string,
): Promise<boolean> {
  return (await getRole(userId, campaignId)) === "dm";
}

/** Returns true if `userId` is a player in `campaignId`. */
export async function isPlayer(
  userId: string,
  campaignId: string,
): Promise<boolean> {
  return (await getRole(userId, campaignId)) === "player";
}

/** Returns true if `userId` is any member (DM or player) of `campaignId`. */
export async function isMember(
  userId: string,
  campaignId: string,
): Promise<boolean> {
  return (await getRole(userId, campaignId)) !== null;
}
