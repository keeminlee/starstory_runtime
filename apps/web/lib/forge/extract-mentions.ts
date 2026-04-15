// extract-mentions.ts — Forge sub-step 5.2
// Pure helpers for working with entity mentions.
//
// parseMentions: extracts @{entity-name} tokens from a markdown string.
// extractSessionEntities: given entity_mentions rows, returns a deduped entity
//   list for a session — consumed by Chronicle downstream (step 8).

export interface EntityMentionRow {
  id: string;
  campaign_id: string;
  entity_id: string;
  document_id: string | null;
  session_id: string | null;
  mention_kind: "planning" | "recap" | "transcript";
  start_offset: number | null;
  end_offset: number | null;
  created_at: number;
}

/**
 * Parse all @{entity-name} tokens from a markdown string.
 * Returns an array of unique entity names (lowercased, deduped).
 * Syntax: @{some entity name}
 */
export function parseMentions(markdown: string): string[] {
  const pattern = /@\{([^}]+)\}/g;
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(markdown)) !== null) {
    const name = match[1].trim();
    if (name) seen.add(name.toLowerCase());
  }
  return Array.from(seen);
}

/**
 * Given a flat list of entity_mentions rows (already filtered to a session),
 * returns a deduped array of entity_ids referenced in that session.
 * Used by Chronicle (step 8) to build a session-scoped entity list.
 */
export function extractSessionEntityIds(
  mentions: EntityMentionRow[],
): string[] {
  const seen = new Set<string>();
  for (const row of mentions) {
    seen.add(row.entity_id);
  }
  return Array.from(seen);
}
