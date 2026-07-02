// compendium/page.tsx — Chronicle sub-step 8.3
//
// Player-safe compendium index.
//
// Security contract (defense-in-depth, three layers):
//   1. SQL SELECT: hidden_description is NEVER selected for non-DM callers (this file).
//   2. API route (entities/[entityId]/route.ts): strips hidden_description at query layer.
//   3. EntityWiki component: guards hidden_description behind isDM prop.
//
// This page replaces the legacy redirect shim (which redirected to ?view=compendium).
// It renders entities directly, grouped by type, each card linking to /compendium/[entityId].
// Only entities with at least one mention in a recap document are shown to players.

import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db/index";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getRole } from "@/lib/auth/campaign-roles";
import type { EntityType } from "@/lib/types/campaign";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string }>;
};

// ---------------------------------------------------------------------------
// DB helpers
// ---------------------------------------------------------------------------

type CampaignRow = { id: string; name: string };

function getCampaignBySlug(slug: string): CampaignRow | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id, name FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as CampaignRow | undefined) ?? null
  );
}

// Explicit column list — no SELECT *. hidden_description is deliberately excluded.
type CompendiumEntityRow = {
  id: string;
  name: string;
  type: EntityType;
  revealed_description: string | null;
};

/**
 * Returns entities that have at least one mention in a recap document,
 * indicating they have been revealed to players in at least one session recap.
 * hidden_description is never selected (defense-in-depth layer 1).
 */
function getRevealedEntities(campaignId: string): CompendiumEntityRow[] {
  const db = getDb();
  // Explicit column list: id, name, type, revealed_description only.
  // hidden_description is omitted from SELECT — never fetched for this surface.
  return db
    .prepare(
      `SELECT DISTINCT e.id, e.name, e.type, e.revealed_description
       FROM entities e
       INNER JOIN entity_mentions em ON em.entity_id = e.id
       INNER JOIN documents d        ON d.id = em.document_id
       WHERE e.campaign_id = ?
         AND d.doc_type = 'recap'
       ORDER BY e.type ASC, e.name ASC`,
    )
    .all(campaignId) as CompendiumEntityRow[];
}

// ---------------------------------------------------------------------------
// Display helpers
// ---------------------------------------------------------------------------

const TYPE_LABELS: Record<EntityType, string> = {
  PC: "Player Characters",
  NPC: "NPCs",
  location: "Locations",
  faction: "Factions",
  item: "Items",
};

const TYPE_ORDER: EntityType[] = ["PC", "NPC", "location", "faction", "item"];

function groupByType(
  entities: CompendiumEntityRow[],
): Map<EntityType, CompendiumEntityRow[]> {
  const groups = new Map<EntityType, CompendiumEntityRow[]>();
  for (const e of entities) {
    const list = groups.get(e.type) ?? [];
    list.push(e);
    groups.set(e.type, list);
  }
  return groups;
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default async function CompendiumPage({ params }: PageProps) {
  const { campaignSlug } = await params;

  const authSession = await getAuthSession();
  if (!authSession?.user?.id) {
    redirect(`/api/auth/signin/discord?callbackUrl=/campaigns/${campaignSlug}/compendium`);
  }

  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) notFound();

  const role = await getRole(authSession.user.id, campaign!.id);
  if (!role) notFound(); // not a member

  const entities = getRevealedEntities(campaign!.id);
  const groups = groupByType(entities);

  return (
    <main className="mx-auto max-w-4xl space-y-10 py-8 px-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-100">Compendium</h1>
        <p className="text-sm text-slate-400">{campaign!.name}</p>
      </header>

      {entities.length === 0 && (
        <p className="text-slate-400 italic">
          No entities have been revealed yet. Check back after the next session recap.
        </p>
      )}

      {TYPE_ORDER.filter((t) => groups.has(t)).map((type) => {
        const group = groups.get(type)!;
        return (
          <section key={type} className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-200 border-b border-slate-700 pb-1">
              {TYPE_LABELS[type]}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {group.map((entity) => (
                <li key={entity.id}>
                  <Link
                    href={`/campaigns/${campaignSlug}/compendium/${entity.id}`}
                    className="block rounded-lg border border-slate-700 bg-slate-800 p-4 hover:border-slate-500 hover:bg-slate-750 transition-colors"
                  >
                    <p className="font-medium text-slate-100">{entity.name}</p>
                    {entity.revealed_description && (
                      <p className="mt-1 text-sm text-slate-400 line-clamp-2">
                        {entity.revealed_description}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
