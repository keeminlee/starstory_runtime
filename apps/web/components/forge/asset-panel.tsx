"use client";

// AssetPanel — Forge sub-step 5.3
// Displays attachments for the current session or document scope.
// Upload zone: drag-and-drop or click-to-pick (multi-file).
// Client-side MIME filter: image/png, image/jpeg, image/webp only.
// DM-only: upload zone and delete buttons are hidden for players.
// Thumbnails rendered via the GET-bytes route.

import { useState, useEffect, useRef, useCallback } from "react";
import { Upload, Trash2, Loader2, ImageIcon } from "lucide-react";
import type { Attachment } from "@/lib/types/campaign";

const ACCEPTED_MIMES = ["image/png", "image/jpeg", "image/webp"] as const;
const ACCEPTED_MIME_SET = new Set<string>(ACCEPTED_MIMES);
const ACCEPTED_ACCEPT = ACCEPTED_MIMES.join(",");

type AssetPanelProps = {
  campaignSlug: string;
  sessionId?: string;
  documentId?: string;
  /** If true the user is a DM and may upload/delete. */
  isDM: boolean;
};

export function AssetPanel({
  campaignSlug,
  sessionId,
  documentId,
  isDM,
}: AssetPanelProps) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Build the list query string.
  const listUrl = useCallback((): string => {
    const base = `/api/campaigns/${campaignSlug}/attachments`;
    if (sessionId) return `${base}?sessionId=${encodeURIComponent(sessionId)}`;
    if (documentId) return `${base}?documentId=${encodeURIComponent(documentId)}`;
    return base;
  }, [campaignSlug, sessionId, documentId]);

  // Fetch attachment list on mount / scope change.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(listUrl())
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load attachments (${res.status})`);
        const data = (await res.json()) as { attachments: Attachment[] };
        return data.attachments;
      })
      .then((rows) => {
        if (!cancelled) setAttachments(rows);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to load attachments");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listUrl]);

  async function uploadFiles(files: FileList | File[]) {
    if (!isDM) return;
    const fileArray = Array.from(files);
    const valid = fileArray.filter((f) => ACCEPTED_MIME_SET.has(f.type));
    if (valid.length === 0) {
      setUploadError("No accepted files (png / jpg / webp only)");
      return;
    }
    if (valid.length < fileArray.length) {
      setUploadError(
        `${fileArray.length - valid.length} file(s) skipped (unsupported type)`,
      );
    }

    setUploading(true);
    setUploadError(null);

    const form = new FormData();
    valid.forEach((f) => form.append("file", f));
    if (sessionId) form.append("session_id", sessionId);
    if (documentId) form.append("document_id", documentId);

    try {
      const res = await fetch(
        `/api/campaigns/${campaignSlug}/attachments`,
        { method: "POST", body: form },
      );
      if (res.status === 415) {
        setUploadError("Unsupported file type — only png, jpg, webp accepted");
        return;
      }
      if (res.status === 413) {
        setUploadError("One or more files exceed the 25 MB limit");
        return;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Upload failed (${res.status})`);
      }
      const data = (await res.json()) as { attachments: Attachment[] };
      setAttachments((prev) => [...prev, ...data.attachments]);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Upload failed",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!isDM || deletingId) return;
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/campaigns/${campaignSlug}/attachments/${id}`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Delete failed (${res.status})`);
      }
      setAttachments((prev) => prev.filter((a) => a.id !== id));
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Delete failed",
      );
    } finally {
      setDeletingId(null);
    }
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    if (!isDM) return;
    void uploadFiles(e.dataTransfer.files);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      void uploadFiles(e.target.files);
      // Reset so the same file can be re-selected.
      e.target.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Assets
        </span>
        {isDM && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted disabled:opacity-50 transition-colors"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Upload
          </button>
        )}
      </div>

      {/* Hidden file input */}
      {isDM && (
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_ACCEPT}
          className="hidden"
          onChange={onFileChange}
        />
      )}

      {/* Drag-and-drop zone (DM only) */}
      {isDM && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed p-4 text-center text-xs text-muted-foreground transition-colors ${
            dragOver ? "border-primary bg-primary/5" : "border-border"
          }`}
        >
          <ImageIcon className="h-5 w-5 opacity-40" />
          <span>Drag images here or click Upload</span>
          <span className="text-[10px] opacity-60">PNG · JPG · WEBP · max 25 MB</span>
        </div>
      )}

      {uploadError && (
        <p className="text-xs text-destructive">{uploadError}</p>
      )}

      {/* Content */}
      {loading && (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      )}

      {!loading && error && (
        <p className="text-xs text-destructive">{error}</p>
      )}

      {!loading && !error && attachments.length === 0 && (
        <p className="py-4 text-center text-xs text-muted-foreground">
          No assets yet.
        </p>
      )}

      {!loading && !error && attachments.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {attachments.map((a) => (
            <div
              key={a.id}
              className="group relative overflow-hidden rounded-md border border-border bg-muted/30"
            >
              {/* Thumbnail via GET-bytes route */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/campaigns/${campaignSlug}/attachments/${a.id}`}
                alt={a.filename}
                className="h-24 w-full object-cover"
                loading="lazy"
              />
              <div className="flex items-center justify-between gap-1 px-1.5 py-1">
                <span
                  className="truncate text-[10px] text-muted-foreground"
                  title={a.filename}
                >
                  {a.filename}
                </span>
                {isDM && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(a.id)}
                    disabled={deletingId === a.id}
                    className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-destructive disabled:opacity-50 transition-colors"
                    aria-label={`Delete ${a.filename}`}
                  >
                    {deletingId === a.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Trash2 className="h-3 w-3" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
