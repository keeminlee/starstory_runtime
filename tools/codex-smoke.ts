// One-shot smoke test for the openai-codex provider.
// Hits the user's ChatGPT/Codex subscription (~/.codex/auth.json).
// Run: npx tsx tools/codex-smoke.ts
import { chatWithOpenAICodex } from "../src/llm/codex.js";

async function main() {
  const t0 = Date.now();
  const text = await chatWithOpenAICodex({
    systemPrompt: "You are a friendly assistant. Be brief.",
    userMessage: "say hi in 3 words",
    model: "gpt-5.4-mini",
    maxTokens: 50,
  });
  const elapsed = Date.now() - t0;
  console.log(`[ok] elapsed=${elapsed}ms response=${JSON.stringify(text)}`);
}

main().catch((err) => {
  console.error(`[fail] ${err?.message ?? err}`);
  if (err?.stack) console.error(err.stack);
  process.exit(1);
});
