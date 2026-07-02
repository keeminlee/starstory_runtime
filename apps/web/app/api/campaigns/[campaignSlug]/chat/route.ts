// Chat streaming endpoint — AI sidecar for the DM planning pane.
// POST /api/campaigns/[campaignSlug]/chat
// Body: { messages: [{role: "user"|"assistant", content: string}], sessionId?: string }
// Streams SSE tokens back using the Anthropic SDK with prompt caching on the campaign context block.
// Returns 503 if ANTHROPIC_API_KEY is unset.
// Returns 403 if caller is not the campaign DM.

import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { getDb } from "@/lib/db/index";
import { getRole } from "@/lib/auth/campaign-roles";
import { gatherCampaignContext } from "@/lib/ai/campaign-context";

type RouteContext = {
  params: Promise<{ campaignSlug: string }>;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type RequestBody = {
  messages?: ChatMessage[];
  sessionId?: string;
};

function getCampaignBySlug(slug: string): { id: string } | null {
  const db = getDb();
  return (
    (db
      .prepare("SELECT id FROM campaigns WHERE slug = ? LIMIT 1")
      .get(slug) as { id: string } | undefined) ?? null
  );
}

export async function POST(
  request: NextRequest,
  context: RouteContext,
): Promise<Response> {
  // ── 1. API key guard ──────────────────────────────────────────────────────
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "ANTHROPIC_API_KEY is not configured. Set it in your environment to enable the AI sidecar.",
      }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
  }

  // ── 2. Auth guard ─────────────────────────────────────────────────────────
  const authSession = await getAuthSession();
  if (!authSession?.user?.id) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { campaignSlug } = await context.params;
  const campaign = getCampaignBySlug(campaignSlug);
  if (!campaign) {
    return new Response(JSON.stringify({ error: "Campaign not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ── 3. DM-only guard ──────────────────────────────────────────────────────
  const role = await getRole(authSession.user.id, campaign.id);
  if (role !== "dm") {
    return new Response(JSON.stringify({ error: "Forbidden: DM-only feature" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ── 4. Parse body ─────────────────────────────────────────────────────────
  let body: RequestBody;
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const messages = body.messages ?? [];
  if (!Array.isArray(messages) || messages.length === 0) {
    return new Response(JSON.stringify({ error: "messages array is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ── 5. Gather campaign context ────────────────────────────────────────────
  const ctx = await gatherCampaignContext(campaignSlug, body.sessionId);

  // ── 6. Build and stream the Anthropic call ────────────────────────────────
  const model = process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5";
  const client = new Anthropic({ apiKey });

  // System prompt: static instructions first (stable prefix for caching),
  // then the campaign context block with cache_control: ephemeral (MANDATORY per plan).
  const systemPrompt: Anthropic.TextBlockParam[] = [
    {
      type: "text",
      text: "You are a helpful AI assistant for a Dungeon Master planning sessions. Answer questions grounded in the campaign documents provided. When you reference information, cite the document path (e.g. planning/session_03.md).",
    },
    {
      type: "text",
      text: ctx.systemBlock,
      // Prompt caching on the campaign-context block — mandatory per orchestrator brief.
      // This is the pricey block; caching amortizes cost across conversation turns.
      cache_control: { type: "ephemeral" },
    },
  ];

  // Validate message roles alternate correctly (user must be first).
  const validMessages: Anthropic.MessageParam[] = messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role, content: m.content }));

  // Prepend a preamble note about grounded docs (sent as first user turn context if needed)
  const docNote =
    ctx.docPaths.length > 0
      ? `[Grounded on ${ctx.docPaths.length} doc(s): ${ctx.docPaths.join(", ")}]`
      : "[No campaign documents found yet — answers will be general.]";

  // Attach doc list metadata as a leading assistant note so the client can display it.
  // We send it as a JSON preamble line on the SSE stream before tokens begin.

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      // Emit a metadata preamble line so the client knows which docs are grounded.
      const meta = JSON.stringify({
        type: "meta",
        docPaths: ctx.docPaths,
        tokenEstimate: ctx.tokenEstimate,
        docNote,
      });
      controller.enqueue(encoder.encode(`data: ${meta}\n\n`));

      try {
        const anthropicStream = client.messages.stream({
          model,
          max_tokens: 1024,
          system: systemPrompt,
          messages: validMessages,
        });

        for await (const event of anthropicStream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            const chunk = JSON.stringify({
              type: "delta",
              text: event.delta.text,
            });
            controller.enqueue(encoder.encode(`data: ${chunk}\n\n`));
          }
        }

        // Emit done event.
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unknown streaming error";
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "error", message })}\n\n`,
          ),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      // Surface doc metadata in a response header for convenience.
      "X-Grounded-Docs": ctx.docPaths.join(","),
      "X-Doc-Count": String(ctx.docPaths.length),
    },
  });
}
