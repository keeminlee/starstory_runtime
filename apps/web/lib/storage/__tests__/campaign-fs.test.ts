import { afterEach, beforeEach, describe, expect, test } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  readMarkdown,
  writeMarkdown,
  listMarkdown,
  resolveMarkdownPath,
  writeAsset,
  readAsset,
  listAssets,
  resolveStoredAssetPath,
  deleteAsset,
} from "../campaign-fs";

let tempRoot: string;
const originalEnv = process.env.CAMPAIGNS_ROOT;

beforeEach(() => {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "starstory-fs-test-"));
  process.env.CAMPAIGNS_ROOT = tempRoot;
});

afterEach(() => {
  if (originalEnv === undefined) delete process.env.CAMPAIGNS_ROOT;
  else process.env.CAMPAIGNS_ROOT = originalEnv;
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe("campaign-fs markdown", () => {
  test("write + read roundtrip for planning folder", () => {
    writeMarkdown("c1", "planning", "session_01.md", "# hi\n");
    expect(readMarkdown("c1", "planning", "session_01.md")).toBe("# hi\n");
  });

  test("write + read roundtrip for recaps folder", () => {
    writeMarkdown("c1", "recaps", "session_01.md", "recap");
    expect(readMarkdown("c1", "recaps", "session_01.md")).toBe("recap");
  });

  test("readMarkdown returns null for missing file", () => {
    expect(readMarkdown("c1", "planning", "nope.md")).toBeNull();
  });

  test("listMarkdown returns sorted .md filenames only", () => {
    writeMarkdown("c1", "planning", "session_02.md", "b");
    writeMarkdown("c1", "planning", "session_01.md", "a");
    // Also drop a non-md file — should be filtered out
    const planningDir = path.join(tempRoot, "c1", "planning");
    fs.writeFileSync(path.join(planningDir, "notes.txt"), "x");
    expect(listMarkdown("c1", "planning")).toEqual([
      "session_01.md",
      "session_02.md",
    ]);
  });

  test("listMarkdown returns [] for missing folder", () => {
    expect(listMarkdown("nonexistent", "planning")).toEqual([]);
  });

  test("resolveMarkdownPath returns an absolute path rooted at CAMPAIGNS_ROOT", () => {
    const p = resolveMarkdownPath("c1", "planning", "session_01.md");
    expect(path.isAbsolute(p)).toBe(true);
    expect(p.startsWith(tempRoot)).toBe(true);
  });
});

describe("campaign-fs assets", () => {
  test("writeAsset returns relative stored_path and real byte_size", () => {
    const buf = Buffer.from("fake png bytes");
    const out = writeAsset("c1", "map.png", buf);
    expect(out.stored_path).toBe("c1/assets/map.png");
    expect(out.byte_size).toBe(buf.length);
  });

  test("readAsset roundtrips buffer", () => {
    const buf = Buffer.from([1, 2, 3, 4]);
    writeAsset("c1", "tok.webp", buf);
    const read = readAsset("c1", "tok.webp");
    expect(read).not.toBeNull();
    expect(Buffer.compare(read!, buf)).toBe(0);
  });

  test("sanitizeFilename strips path separators and unsafe chars", () => {
    const buf = Buffer.from("x");
    const out = writeAsset("c1", "sub/dir/evil:file*.png", buf);
    // '/' '\' ':' '*' '?' '"' '<' '>' '|' all replaced with '_'
    expect(out.stored_path).toBe("c1/assets/sub_dir_evil_file_.png");
    // And the file is actually at the sanitized path, not a subdir
    const absolute = resolveStoredAssetPath(out.stored_path);
    expect(fs.existsSync(absolute)).toBe(true);
  });

  test("listAssets returns sorted filenames", () => {
    writeAsset("c1", "b.jpg", Buffer.from("b"));
    writeAsset("c1", "a.png", Buffer.from("a"));
    expect(listAssets("c1")).toEqual(["a.png", "b.jpg"]);
  });

  test("deleteAsset removes file, no-op on missing", () => {
    const out = writeAsset("c1", "gone.png", Buffer.from("x"));
    expect(readAsset("c1", "gone.png")).not.toBeNull();
    deleteAsset(out.stored_path);
    expect(readAsset("c1", "gone.png")).toBeNull();
    // Idempotent
    expect(() => deleteAsset(out.stored_path)).not.toThrow();
  });

  test("resolveStoredAssetPath returns absolute path", () => {
    const abs = resolveStoredAssetPath("c1/assets/x.png");
    expect(path.isAbsolute(abs)).toBe(true);
    expect(abs).toBe(path.join(tempRoot, "c1", "assets", "x.png"));
  });
});
