"use client";

// NewSessionForm — Forge sub-step 5.1
// Owns the full new-session form: session number + title inputs.
// On submit POSTs JSON to the sessions API, then navigates to the new
// planning pane. Rendered inside the DM-gated new/page.tsx server component.

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";

type NewSessionFormProps = {
  campaignSlug: string;
  defaultSessionNumber: number;
};

type CreateSessionResponse = {
  session: { id: string };
};

export function NewSessionForm({
  campaignSlug,
  defaultSessionNumber,
}: NewSessionFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    const data = new FormData(e.currentTarget);
    const title = (data.get("title") as string | null)?.trim() || undefined;
    const rawNum = data.get("session_number") as string | null;
    const sessionNumber = rawNum ? parseInt(rawNum, 10) : undefined;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/campaigns/${campaignSlug}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, session_number: sessionNumber }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? `Create failed (${res.status})`);
      }

      const json = (await res.json()) as CreateSessionResponse;
      router.push(
        `/campaigns/${campaignSlug}/sessions/${json.session.id}/plan`,
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to create session",
      );
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">
          <Link
            href={`/campaigns/${campaignSlug}/sessions`}
            className="hover:underline"
          >
            Sessions
          </Link>
          {" / New"}
        </p>
        <h1 className="mt-1 text-xl font-semibold">New Session</h1>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5 rounded-lg border border-border/60 bg-background/60 p-6"
      >
        {/* Session number */}
        <div className="space-y-1.5">
          <label htmlFor="session_number" className="block text-sm font-medium">
            Session number
          </label>
          <input
            id="session_number"
            name="session_number"
            type="number"
            min={1}
            defaultValue={defaultSessionNumber}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
          />
          <p className="text-xs text-muted-foreground">
            Auto-incremented; edit if needed.
          </p>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label htmlFor="title" className="block text-sm font-medium">
            Title{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            placeholder={`Session ${defaultSessionNumber}`}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        {error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50 hover:bg-primary/90 transition-colors"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Creating…" : "Create Session"}
        </button>
      </form>
    </>
  );
}
