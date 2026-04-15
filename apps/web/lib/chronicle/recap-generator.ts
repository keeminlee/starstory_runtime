// recap-generator.ts — single LLM call that produces a recap markdown + divergence JSON.
// Uses prompt caching: campaign-context block is cached (ephemeral), per-session inputs are not.
// Model: claude-haiku-4-5-20251001 (fast, cost-effective for structured extraction).

import Anthropic from "@anthropic-ai/sdk";
import { gatherCampaignContext } from "@/lib/ai/campaign-context";
import { parseDivergenceEnvelope } from "@/lib/chronicle/divergence-detector";
import type { DivergenceReport } from "@/lib/types/divergence";
import { EMPTY_DIVERGENCE_REPORT } from "@/lib/types/divergence";
import type { Entity } from "@/lib/types/campaign";

const MODEL = "claude-haiku-4-5-20251001";
const MAX_TOKENS = 4096;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GenerateRecapInput {
  campaignSlug: string;
  sessionId: string;
  /** Raw transcript text from readLatestTranscript(sessionId).rawText */
  transcript: string;
  /** Full content of the session planning doc markdown */
  planningDocContent: string;
  /** Session-scoped entity list (campaign-scoped stub until sub-step 8.2 lands) */
  entityList: Entity[];
}

export interface GenerateRecapResult {
  recapMarkdown: string;
  divergence: DivergenceReport;
}

// ---------------------------------------------------------------------------
// Prompt builder
// ---------------------------------------------------------------------------

function buildEntityBullets(entities: Entity[]): string {
  if (entities.length === 0) return "(no entities listed)";
  return entities.map((e) => `- ${e.name} (${e.type})`).join("\n");
}

function buildUserPrompt(input: GenerateRecapInput): string {
  return `You are producing a structured session recap for a D&D campaign. \
Analyze the SESSION PLAN and the TRANSCRIPT below, then emit ONLY a single JSON object — no prose, no markdown fences.

The JSON must have exactly two top-level keys:

1. "recap_markdown" (string): A narrative recap of what actually happened during the session, \
written in past tense, 3–6 paragraphs. Use the entity names from the ENTITY LIST for proper-noun normalization. \
Reference the session plan only to highlight what was planned vs what occurred.

2. "divergence" (object): Structured comparison of planned vs actual events with this exact shape:
{
  "planned_events": [{ "id": "p1", "summary": "..." }, ...],
  "actual_events": [{ "summary": "..." }, ...],
  "divergences": [
    {
      "kind": "improvised" | "skipped" | "modified",
      "planned_ref": "p1" | null,
      "actual_ref": "..." | null,
      "note": "..."
    }
  ]
}

Rules for divergence entries:
- "improvised": something happened that was not in the plan. planned_ref = null, actual_ref = summary of what happened.
- "skipped": a planned event did not occur. planned_ref = the plan event id, actual_ref = null.
- "modified": a planned event happened but with meaningful changes. Both refs populated.
- At least one of planned_ref / actual_ref must be non-null per entry.

---
SESSION PLAN:
${input.planningDocContent}

---
ENTITY LIST (use these names for normalization):
${buildEntityBullets(input.entityList)}

---
TRANSCRIPT:
${input.transcript}

---
Respond with ONLY the JSON object. No other text.`;
}

// ---------------------------------------------------------------------------
// LLM call
// ---------------------------------------------------------------------------

interface LLMEnvelope {
  recap_markdown?: unknown;
  divergence?: unknown;
}

async function callLLM(
  systemBlock: string,
  userPrompt: string,
): Promise<{ recapMarkdown: string; divergence: DivergenceReport }> {
  const client = new Anthropic();

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: [
      {
        type: "text",
        text: systemBlock,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: userPrompt,
      },
    ],
  });

  // Extract text from response
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    console.error("[recap-generator] No text block in LLM response");
    return { recapMarkdown: "<failed: no text block>", divergence: EMPTY_DIVERGENCE_REPORT };
  }

  const rawText = textBlock.text.trim();

  // Strip optional markdown fence if the model disobeyed instructions
  const jsonText = rawText.startsWith("```")
    ? rawText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim()
    : rawText;

  let envelope: LLMEnvelope;
  try {
    envelope = JSON.parse(jsonText) as LLMEnvelope;
  } catch {
    console.error("[recap-generator] Failed to parse LLM JSON. Raw:", rawText.slice(0, 500));
    return { recapMarkdown: "<failed: JSON parse error>", divergence: EMPTY_DIVERGENCE_REPORT };
  }

  const recapMarkdown =
    typeof envelope.recap_markdown === "string" && envelope.recap_markdown.length > 0
      ? envelope.recap_markdown
      : "<failed: recap_markdown missing or empty>";

  const divergence =
    envelope.divergence !== undefined
      ? parseDivergenceEnvelope(JSON.stringify(envelope.divergence))
      : EMPTY_DIVERGENCE_REPORT;

  return { recapMarkdown, divergence };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Generate a recap + divergence report for a session using a single cached LLM call.
 *
 * Prompt caching profile:
 *   - System block (campaign docs, ~60k tokens) → cache_control: ephemeral (cached)
 *   - User block (transcript + plan + entities, ~1–5k tokens) → not cached (per-session)
 */
export async function generateRecap(
  input: GenerateRecapInput,
): Promise<GenerateRecapResult> {
  const { systemBlock } = await gatherCampaignContext(input.campaignSlug, input.sessionId);
  const userPrompt = buildUserPrompt(input);
  const { recapMarkdown, divergence } = await callLLM(systemBlock, userPrompt);
  return { recapMarkdown, divergence };
}
