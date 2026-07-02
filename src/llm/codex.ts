import fs from "node:fs";
import { complete, type Context, type Model } from "@mariozechner/pi-ai";
import { resolveCodexAuthFilePath } from "../config/providerSelection.js";

interface CodexAuthFile {
  auth_mode?: string;
  tokens: {
    id_token?: string;
    access_token: string;
    refresh_token?: string;
    account_id?: string;
  };
  last_refresh?: string;
}

function loadCodexAuth(): CodexAuthFile {
  const p = resolveCodexAuthFilePath();
  if (!fs.existsSync(p)) {
    throw new Error(
      `Codex auth file not found at ${p}. Run \`codex login\` (or set OPENAI_CODEX_AUTH_FILE).`
    );
  }
  const raw = fs.readFileSync(p, "utf8");
  const parsed = JSON.parse(raw) as CodexAuthFile;
  if (!parsed?.tokens?.access_token) {
    throw new Error(`Codex auth file at ${p} is missing tokens.access_token.`);
  }
  return parsed;
}

function buildCodexModel(modelId: string): Model<"openai-codex-responses"> {
  return {
    id: modelId,
    name: modelId,
    api: "openai-codex-responses",
    provider: "openai-codex",
    baseUrl: "https://chatgpt.com/backend-api",
    reasoning: true,
    input: ["text"],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 272_000,
    maxTokens: 128_000,
  };
}

export async function chatWithOpenAICodex(opts: {
  systemPrompt: string;
  userMessage: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json_object";
}): Promise<string> {
  const auth = loadCodexAuth();
  const model = buildCodexModel(opts.model);

  let systemPrompt = opts.systemPrompt;
  if (opts.responseFormat === "json_object") {
    systemPrompt = `${systemPrompt}\n\nReturn ONLY a single valid JSON object as your response. No prose, no markdown fences.`;
  }

  const context: Context = {
    systemPrompt,
    messages: [
      { role: "user", content: opts.userMessage, timestamp: Date.now() },
    ],
  };

  // Note: Codex backend rejects `temperature` for gpt-5.x reasoning models
  // ({"detail":"Unsupported parameter: temperature"}). Intentionally omitted.
  const result = await complete(model, context, {
    apiKey: auth.tokens.access_token,
    maxTokens: opts.maxTokens,
  });

  if (result.stopReason === "error" || result.errorMessage) {
    throw new Error(result.errorMessage ?? "OpenAI Codex completion failed");
  }

  const text = result.content
    .filter((block): block is { type: "text"; text: string; textSignature?: string } => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("Empty text response from OpenAI Codex");
  }

  return text;
}
