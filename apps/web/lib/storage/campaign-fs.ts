// Thin file system abstraction for campaign markdown documents.
// All paths are rooted at CAMPAIGNS_ROOT (env var) or process.cwd()/campaigns.
// Supports two folder types: 'planning' and 'recaps'.

import fs from "node:fs";
import path from "node:path";

export type CampaignFolder = "planning" | "recaps";

function getCampaignsRoot(): string {
  return process.env.CAMPAIGNS_ROOT
    ? path.resolve(process.env.CAMPAIGNS_ROOT)
    : path.resolve(process.cwd(), "campaigns");
}

function resolveFilePath(
  campaignSlug: string,
  folder: CampaignFolder,
  filename: string,
): string {
  return path.join(getCampaignsRoot(), campaignSlug, folder, filename);
}

function ensureDir(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

/** Read a markdown file from the campaign folder. Returns null if not found. */
export function readMarkdown(
  campaignSlug: string,
  folder: CampaignFolder,
  filename: string,
): string | null {
  const filePath = resolveFilePath(campaignSlug, folder, filename);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath, "utf8");
}

/** Write content to a markdown file in the campaign folder, creating dirs as needed. */
export function writeMarkdown(
  campaignSlug: string,
  folder: CampaignFolder,
  filename: string,
  content: string,
): void {
  const filePath = resolveFilePath(campaignSlug, folder, filename);
  ensureDir(filePath);
  fs.writeFileSync(filePath, content, "utf8");
}

/** List all markdown files in a campaign folder. Returns [] if folder doesn't exist. */
export function listMarkdown(
  campaignSlug: string,
  folder: CampaignFolder,
): string[] {
  const dir = path.join(getCampaignsRoot(), campaignSlug, folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort();
}

/** Resolve the absolute file path for a campaign document (for storing in DB). */
export function resolveMarkdownPath(
  campaignSlug: string,
  folder: CampaignFolder,
  filename: string,
): string {
  return resolveFilePath(campaignSlug, folder, filename);
}
