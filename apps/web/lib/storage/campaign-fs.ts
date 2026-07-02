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

// ---------------------------------------------------------------------------
// Asset helpers — BYO image upload (png / jpeg / webp)
// Assets land under {CAMPAIGNS_ROOT}/{campaignSlug}/assets/{sanitizedFilename}.
// stored_path is relative to CAMPAIGNS_ROOT, e.g. "my-campaign/assets/map.png".
// ---------------------------------------------------------------------------

const UNSAFE_PATH_RE = /[/\\:*?"<>|]/g;

/** Sanitize a filename: strip path separators and replace unsafe chars with '_'. */
function sanitizeFilename(raw: string): string {
  return raw.replace(UNSAFE_PATH_RE, "_");
}

function resolveAssetFilePath(campaignSlug: string, filename: string): string {
  return path.join(getCampaignsRoot(), campaignSlug, "assets", filename);
}

/** Stored path is relative to CAMPAIGNS_ROOT, used as the DB value. */
function toStoredPath(campaignSlug: string, filename: string): string {
  return `${campaignSlug}/assets/${filename}`;
}

/**
 * Write an asset buffer to {slug}/assets/{sanitizedFilename}.
 * Returns { stored_path, byte_size } for DB insertion.
 */
export function writeAsset(
  campaignSlug: string,
  filename: string,
  buffer: Buffer,
): { stored_path: string; byte_size: number } {
  const safe = sanitizeFilename(filename);
  const filePath = resolveAssetFilePath(campaignSlug, safe);
  ensureDir(filePath);
  fs.writeFileSync(filePath, buffer);
  return { stored_path: toStoredPath(campaignSlug, safe), byte_size: buffer.length };
}

/**
 * Read an asset as a Buffer. Returns null if the file does not exist.
 * Accepts either a stored_path (relative) or just a filename.
 */
export function readAsset(
  campaignSlug: string,
  filename: string,
): Buffer | null {
  const safe = sanitizeFilename(filename);
  const filePath = resolveAssetFilePath(campaignSlug, safe);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath);
}

/**
 * Resolve an absolute filesystem path from a stored_path column value.
 * stored_path is relative to CAMPAIGNS_ROOT (e.g. "my-campaign/assets/map.png").
 */
export function resolveStoredAssetPath(storedPath: string): string {
  return path.join(getCampaignsRoot(), storedPath);
}

/**
 * List sanitized asset filenames under {slug}/assets/.
 * Returns [] if the directory does not exist yet.
 */
export function listAssets(campaignSlug: string): string[] {
  const dir = path.join(getCampaignsRoot(), campaignSlug, "assets");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).sort();
}

/**
 * Delete an asset file at the given stored_path. No-op if the file is missing.
 */
export function deleteAsset(storedPath: string): void {
  const filePath = resolveStoredAssetPath(storedPath);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}
