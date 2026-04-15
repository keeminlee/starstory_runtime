// campaign-context.ts — pure module for gathering campaign docs into an AI system block.
// No embeddings, no vector store, no chunking. Read-all-under-token-budget strategy (v1a).

import { listMarkdown, readMarkdown } from "@/lib/storage/campaign-fs";

const CHARS_PER_TOKEN = 4;

const PREAMBLE = `You are an AI assistant grounded in the following campaign documents. \
When answering, cite doc paths (e.g. planning/session_03.md). \
If asked something not covered in the documents, say so explicitly. \
Help the DM think through session plans, NPCs, locations, encounters, and story beats.`;

export interface CampaignContextResult {
  /** Full system block string to pass to the Anthropic API. */
  systemBlock: string;
  /** Relative doc paths included (e.g. ["planning/session_01.md", "recaps/recap_01.md"]). */
  docPaths: string[];
  /** Approximate token estimate (chars / 4). */
  tokenEstimate: number;
}

/**
 * Reads all markdown docs under {campaignSlug}/planning/ and {campaignSlug}/recaps/,
 * concatenates them into a single system block, truncating at ~60k tokens.
 *
 * Each doc is formatted as:
 *   ---
 *   Doc: planning/session_03.md
 *   ---
 *   {content}
 *
 * @param campaignSlug - campaign slug used to resolve file paths via campaign-fs
 * @param _sessionId   - optional, reserved for future session-scoped narrowing
 */
export async function gatherCampaignContext(
  campaignSlug: string,
  _sessionId?: string,
): Promise<CampaignContextResult> {
  const TOKEN_BUDGET = 60_000;
  const CHAR_BUDGET = TOKEN_BUDGET * CHARS_PER_TOKEN; // 240,000 chars

  const planningFiles = listMarkdown(campaignSlug, "planning");
  const recapFiles = listMarkdown(campaignSlug, "recaps");

  const allEntries: Array<{ relPath: string; folder: "planning" | "recaps"; filename: string }> = [
    ...planningFiles.map((f) => ({ relPath: `planning/${f}`, folder: "planning" as const, filename: f })),
    ...recapFiles.map((f) => ({ relPath: `recaps/${f}`, folder: "recaps" as const, filename: f })),
  ];

  const sections: string[] = [];
  const docPaths: string[] = [];
  let charCount = PREAMBLE.length;

  for (const entry of allEntries) {
    const content = readMarkdown(campaignSlug, entry.folder, entry.filename);
    if (content === null) continue;

    const section = `---\nDoc: ${entry.relPath}\n---\n${content}\n\n`;
    const sectionChars = section.length;

    if (charCount + sectionChars > CHAR_BUDGET) {
      // Truncate: include as much as fits, then stop.
      const remaining = CHAR_BUDGET - charCount;
      if (remaining > 200) {
        sections.push(section.slice(0, remaining) + "\n[...truncated]\n");
        docPaths.push(entry.relPath);
      }
      break;
    }

    sections.push(section);
    docPaths.push(entry.relPath);
    charCount += sectionChars;
  }

  const docsBlock = sections.join("");
  const systemBlock = docsBlock.length > 0
    ? `${PREAMBLE}\n\n${docsBlock}`
    : PREAMBLE;

  const tokenEstimate = Math.ceil(systemBlock.length / CHARS_PER_TOKEN);

  return { systemBlock, docPaths, tokenEstimate };
}
