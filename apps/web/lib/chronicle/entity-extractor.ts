// entity-extractor.ts — Chronicle sub-step 8.2
// Extracts new entities and description updates from a generated recap using
// a single lightweight LLM call (claude-haiku-4-5-20251001).
//
// Input:  recap markdown + list of existing campaign entities
// Output: { new_entities, description_updates } — caller inserts into entity_updates table

import Anthropic from "@anthropic-ai/sdk";
import type { Entity } from "@/lib/types/campaign";
import type {
  ExtractEntityUpdatesResult,
  ExtractedNewEntity,
  ExtractedDescriptionUpdate,
  EntityType,
} from "@/lib/types/entity-update";

const MODEL = "claude-haiku-4-5-20251001";
const MAX_TOKENS = 2048;

// ---------------------------------------------------------------------------
// Input type
// ---------------------------------------------------------------------------

export interface ExtractEntityUpdatesInput {
  campaignSlug: string;
  sessionId: string;
  /** The generated recap markdown from sub-step 8.1. */
  recapMarkdown: string;
  /** Current campaign/session entity list (used for deduplication context). */
  existingEntities: Entity[];
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are an entity extraction assistant for a tabletop RPG campaign manager.
You will receive a session recap (markdown) and a list of existing campaign entities.
Your job is to identify:
1. NEW entities: people, places, factions, or items that appear in the recap but are NOT in the existing entity list.
2. DESCRIPTION UPDATES: existing entities whose description should be expanded based on new information revealed in the recap.

Respond ONLY with a single JSON object matching this exact shape — no prose, no markdown fences:
{
  "new_entities": [
    {
      "name": "Entity Name",
      "type": "NPC" | "PC" | "location" | "faction" | "item",
      "revealed_description": "Player-visible description based on recap.",
      "hidden_description": "DM-only notes, or omit if none."
    }
  ],
  "description_updates": [
    {
      "entity_id": "<id from existing entity list>",
      "new_text": "New paragraph to append to revealed_description."
    }
  ]
}

Rules:
- Only include entities clearly named in the recap. Do not invent entities.
- For new_entities: include hidden_description only if the recap implies hidden context.
- For description_updates: only suggest an update if the recap reveals genuinely new information not already in the existing description. new_text should be a self-contained paragraph.
- Return empty arrays if nothing qualifies. Never return null for the arrays.
- entity_id in description_updates must match an id from the EXISTING ENTITIES list exactly.`;

function buildUserPrompt(input: ExtractEntityUpdatesInput): string {
  const entityLines =
    input.existingEntities.length === 0
      ? "(no existing entities)"
      : input.existingEntities
          .map(
            (e) =>
              `- id: ${e.id} | name: ${e.name} | type: ${e.type} | desc: ${
                e.revealed_description?.slice(0, 120) ?? "(none)"
              }`,
          )
          .join("\n");

  return `EXISTING ENTITIES:
${entityLines}

---
SESSION RECAP:
${input.recapMarkdown}

---
Extract entity changes. Respond with ONLY the JSON object.`;
}

// ---------------------------------------------------------------------------
// LLM call
// ---------------------------------------------------------------------------

interface LLMEnvelope {
  new_entities?: unknown;
  description_updates?: unknown;
}

function isValidEntityType(v: unknown): v is EntityType {
  return (
    typeof v === "string" &&
    ["PC", "NPC", "location", "faction", "item"].includes(v)
  );
}

function parseNewEntities(raw: unknown): ExtractedNewEntity[] {
  if (!Array.isArray(raw)) return [];
  const out: ExtractedNewEntity[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as Record<string, unknown>).name === "string" &&
      isValidEntityType((item as Record<string, unknown>).type) &&
      typeof (item as Record<string, unknown>).revealed_description === "string"
    ) {
      const rec = item as Record<string, unknown>;
      out.push({
        name: rec.name as string,
        type: rec.type as EntityType,
        revealed_description: rec.revealed_description as string,
        ...(typeof rec.hidden_description === "string" && rec.hidden_description
          ? { hidden_description: rec.hidden_description as string }
          : {}),
      });
    }
  }
  return out;
}

function parseDescriptionUpdates(raw: unknown): ExtractedDescriptionUpdate[] {
  if (!Array.isArray(raw)) return [];
  const out: ExtractedDescriptionUpdate[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as Record<string, unknown>).entity_id === "string" &&
      typeof (item as Record<string, unknown>).new_text === "string"
    ) {
      const rec = item as Record<string, unknown>;
      out.push({
        entity_id: rec.entity_id as string,
        new_text: rec.new_text as string,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Calls the LLM to extract entity changes from a session recap.
 * Returns { new_entities, description_updates }.
 * Returns empty arrays on any parse failure — never throws.
 */
export async function extractEntityUpdates(
  input: ExtractEntityUpdatesInput,
): Promise<ExtractEntityUpdatesResult> {
  const client = new Anthropic();

  let rawText: string;
  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: buildUserPrompt(input),
        },
      ],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      console.error("[entity-extractor] No text block in LLM response");
      return { new_entities: [], description_updates: [] };
    }
    rawText = textBlock.text.trim();
  } catch (err) {
    console.error("[entity-extractor] LLM call failed:", err);
    return { new_entities: [], description_updates: [] };
  }

  // Strip optional markdown fence
  const jsonText = rawText.startsWith("```")
    ? rawText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim()
    : rawText;

  let envelope: LLMEnvelope;
  try {
    envelope = JSON.parse(jsonText) as LLMEnvelope;
  } catch {
    console.error(
      "[entity-extractor] Failed to parse JSON. Raw:",
      rawText.slice(0, 500),
    );
    return { new_entities: [], description_updates: [] };
  }

  const new_entities = parseNewEntities(envelope.new_entities);
  const description_updates = parseDescriptionUpdates(envelope.description_updates);

  console.log(
    `[entity-extractor] Extracted ${new_entities.length} new entities, ${description_updates.length} description updates for session ${input.sessionId}`,
  );

  return { new_entities, description_updates };
}
