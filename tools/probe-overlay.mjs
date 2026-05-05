#!/usr/bin/env node
/**
 * Headless probe of the overlay dock — confirms tokens render and reports
 * what state each one is in (hidden / visible / speaking). Diagnoses the
 * "Built tokens for 2 characters but I see nothing" gap between the server
 * and the rendered overlay.
 *
 * Usage:
 *   node tools/probe-overlay.mjs [http://localhost:7777/overlay]
 */

import { chromium } from "playwright";

const url = process.argv[2] ?? "http://localhost:7777/overlay";

const consoleLines = [];
const errors = [];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

page.on("console", (msg) => {
  consoleLines.push(`[${msg.type()}] ${msg.text()}`);
});
page.on("pageerror", (err) => {
  errors.push(String(err));
});

try {
  await page.goto(url, { waitUntil: "networkidle", timeout: 10_000 });
} catch (err) {
  console.error(`Failed to load overlay: ${err.message}`);
  process.exit(2);
}

// Give the WS state-sync a moment to land.
await page.waitForTimeout(1_500);

const tokensJson = await page.evaluate(async () => {
  try {
    const res = await fetch("/tokens.json");
    return res.ok ? await res.json() : { error: `${res.status} ${res.statusText}` };
  } catch (err) {
    return { error: String(err) };
  }
});

const tokenBar = await page.evaluate(() => {
  const bar = document.getElementById("tokenBar");
  if (!bar) return { found: false };
  const tokens = Array.from(bar.querySelectorAll(".token")).map((t) => {
    const style = window.getComputedStyle(t);
    const label = t.querySelector(".token-label")?.textContent ?? "(no label)";
    return {
      id: t.id,
      label,
      display: style.display,
      visibility: style.visibility,
      opacity: style.opacity,
      classes: t.className,
    };
  });
  return { found: true, count: tokens.length, tokens };
});

const wsState = await page.evaluate(() => {
  return {
    speaking: window.__speakingState ? Object.fromEntries(window.__speakingState) : "(not exposed)",
    presence: window.__presenceState ? Object.fromEntries(window.__presenceState) : "(not exposed)",
  };
});

console.log("=== /tokens.json ===");
console.log(JSON.stringify(tokensJson, null, 2));
console.log("\n=== token bar DOM ===");
console.log(JSON.stringify(tokenBar, null, 2));
console.log("\n=== ws state (if exposed) ===");
console.log(JSON.stringify(wsState, null, 2));
console.log("\n=== console ===");
for (const line of consoleLines) console.log(line);
if (errors.length > 0) {
  console.log("\n=== page errors ===");
  for (const err of errors) console.error(err);
}

await browser.close();
process.exit(0);
