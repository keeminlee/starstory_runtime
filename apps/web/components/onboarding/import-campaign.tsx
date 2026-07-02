"use client";

/**
 * ImportCampaignForm — upload existing .md / .txt campaign files into a new campaign.
 *
 * Browser support notes:
 * - `webkitdirectory` allows whole-folder drag-and-drop / selection in Chrome/Edge/Safari.
 *   Firefox supports it since v112. The `multiple` attribute allows individual file picks.
 * - Relative paths are read from `file.webkitRelativePath` (non-empty when webkitdirectory
 *   is used) or fall back to `file.name` for individual file picks.
 * - ZIP decompression is explicitly out of scope for MVP.
 * - .docx and other binary formats are rejected client-side and server-side.
 */

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

const ALLOWED_EXTS = [".md", ".txt"];

function isAllowed(filename: string): boolean {
  const lower = filename.toLowerCase();
  return ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ImportCampaignForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [rejectedNames, setRejectedNames] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    const allowed: File[] = [];
    const rejected: string[] = [];

    for (const f of picked) {
      if (isAllowed(f.name)) {
        allowed.push(f);
      } else {
        rejected.push(f.name);
      }
    }

    setFiles(allowed);
    setRejectedNames(rejected);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Campaign name is required.");
      return;
    }
    if (files.length === 0) {
      setError("Select at least one .md or .txt file to import.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());

      for (const file of files) {
        formData.append("files", file);
        // webkitRelativePath is non-empty for folder picks; fall back to file.name
        const relativePath =
          (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
          file.name;
        formData.append("relativePaths", relativePath);
      }

      const res = await fetch("/api/campaigns", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? `Unexpected error (${res.status})`);
      }

      const data = (await res.json()) as { campaign: { slug: string } };
      router.push(`/campaigns/${data.campaign.slug}/workspace`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Campaign name */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ic-name" className="text-sm font-medium text-foreground">
          Campaign name <span aria-hidden="true" className="text-rose-400">*</span>
        </label>
        <input
          id="ic-name"
          type="text"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="D&D Campaign 2"
          className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
      </div>

      {/* File picker */}
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-foreground">
          Files <span aria-hidden="true" className="text-rose-400">*</span>
        </span>

        {/* Folder picker (webkitdirectory) */}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              if (inputRef.current) {
                inputRef.current.removeAttribute("multiple");
                inputRef.current.setAttribute("webkitdirectory", "");
                inputRef.current.click();
              }
            }}
            className="flex-1 rounded-md border border-dashed border-border px-4 py-3 text-sm text-muted-foreground transition hover:border-primary hover:text-foreground"
          >
            Select folder
            <span className="block text-xs text-muted-foreground/70 mt-0.5">(preserves nested structure)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (inputRef.current) {
                inputRef.current.removeAttribute("webkitdirectory");
                inputRef.current.setAttribute("multiple", "");
                inputRef.current.click();
              }
            }}
            className="flex-1 rounded-md border border-dashed border-border px-4 py-3 text-sm text-muted-foreground transition hover:border-primary hover:text-foreground"
          >
            Select files
            <span className="block text-xs text-muted-foreground/70 mt-0.5">(.md and .txt only)</span>
          </button>
        </div>

        {/* Hidden input — accept updated before triggering click */}
        <input
          ref={inputRef}
          type="file"
          accept=".md,.txt"
          className="hidden"
          onChange={handleFilesChange}
        />

        <p className="text-xs text-muted-foreground">
          Accepts <code>.md</code> and <code>.txt</code> only. ZIP and .docx are not accepted (MVP scope).
          Folder structure is preserved under the new campaign.
        </p>
      </div>

      {/* Selected file list */}
      {files.length > 0 ? (
        <div className="rounded-md border border-border bg-background/50 p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {files.length} file{files.length !== 1 ? "s" : ""} selected
          </p>
          <ul className="max-h-40 overflow-y-auto space-y-0.5">
            {files.map((f, i) => (
              <li key={i} className="truncate font-mono text-xs text-foreground">
                {(f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Rejected files */}
      {rejectedNames.length > 0 ? (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3">
          <p className="mb-1 text-xs font-medium text-amber-400">
            {rejectedNames.length} file{rejectedNames.length !== 1 ? "s" : ""} skipped (unsupported format)
          </p>
          <ul className="space-y-0.5">
            {rejectedNames.map((n, i) => (
              <li key={i} className="font-mono text-xs text-muted-foreground">
                {n}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-rose-400">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting || files.length === 0}
        className="self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Importing…" : "Import campaign"}
      </button>
    </form>
  );
}
