// createCampaign — inserts a new campaign and seeds the founding DM membership
// in a single SQLite transaction. This enforces the "creator is DM" invariant.

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/index";
import type { Campaign } from "@/lib/types/campaign";

export type CreateCampaignResult = {
  campaign: Campaign;
  memberId: string;
};

/**
 * Creates a new campaign owned by `ownerUserId` and inserts the owner as the
 * founding DM in campaign_members. Both writes happen in one transaction.
 *
 * @param ownerUserId - Discord user id of the campaign creator (becomes DM).
 * @param name        - Human-readable campaign name.
 * @param slug        - URL-safe unique slug (caller is responsible for uniqueness check).
 */
export function createCampaign(
  ownerUserId: string,
  name: string,
  slug: string,
): CreateCampaignResult {
  const db = getDb();
  const campaignId = randomUUID();
  const memberId = randomUUID();
  const now = new Date().toISOString();

  const run = db.transaction(() => {
    db.prepare(
      `INSERT INTO campaigns (id, name, slug, owner, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(campaignId, name, slug, ownerUserId, now, now);

    db.prepare(
      `INSERT INTO campaign_members (id, campaign_id, user_id, role, invited_by, created_at)
       VALUES (?, ?, ?, 'dm', NULL, ?)`,
    ).run(memberId, campaignId, ownerUserId, now);
  });

  run();

  const campaign: Campaign = {
    id: campaignId,
    name,
    slug,
    owner: ownerUserId,
    created_at: now,
    updated_at: now,
  };

  return { campaign, memberId };
}
