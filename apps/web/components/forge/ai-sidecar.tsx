"use client";

// AiSidecar — AI chat panel grounded in campaign docs.
// Mounts beside the SessionPlanner as a collapsible right-rail.
// Calls POST /api/campaigns/[campaignSlug]/chat, parses SSE stream,
// displays tokens progressively. Shows grounded doc list from the meta event.

import { useState, useRef, useEffect, useCallback } from "react";
import { MessageSquare, X, ChevronRight, Send, Trash2, Loader2 } from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
  /** Only set on the first assistant message of a conversation (the meta preamble). */
  docPaths?: string[];
};

type AiSidecarProps = {
  campaignSlug: string;
  sessionId?: string;
};

export function AiSidecar({ campaignSlug, sessionId }: AiSidecarProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [groundedDocs, setGroundedDocs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Scroll to bottom when messages update.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleClear = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setMessages([]);
    setGroundedDocs([]);
    setError(null);
    setStreaming(false);
  }, []);

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || streaming) return;

    setInput("");
    setError(null);

    const userMessage: Message = { role: "user", content: trimmed };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    // Add empty assistant slot that we'll fill incrementally.
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "" },
    ]);
    setStreaming(true);

    const abortController = new AbortController();
    abortRef.current = abortController;

    try {
      const res = await fetch(`/api/campaigns/${campaignSlug}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          sessionId,
        }),
        signal: abortController.signal,
      });

      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice("data: ".length).trim();
          if (!raw) continue;

          let parsed: { type: string; text?: string; docPaths?: string[]; tokenEstimate?: number; message?: string };
          try {
            parsed = JSON.parse(raw) as typeof parsed;
          } catch {
            continue;
          }

          if (parsed.type === "meta" && parsed.docPaths) {
            setGroundedDocs(parsed.docPaths);
          } else if (parsed.type === "delta" && parsed.text) {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant") {
                next[next.length - 1] = {
                  ...last,
                  content: last.content + parsed.text!,
                };
              }
              return next;
            });
          } else if (parsed.type === "error") {
            throw new Error(parsed.message ?? "Stream error");
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      const msg = err instanceof Error ? err.message : "Failed to connect";
      setError(msg);
      // Remove the empty assistant slot on error.
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.content === "") {
          return prev.slice(0, -1);
        }
        return prev;
      });
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }, [campaignSlug, input, messages, sessionId, streaming]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void handleSend();
      }
    },
    [handleSend],
  );

  // ── Collapsed toggle button ───────────────────────────────────────────────
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex shrink-0 items-center gap-1.5 rounded-l-md border border-border/60 border-r-0 bg-muted/40 px-2 py-3 text-xs text-muted-foreground hover:bg-muted/70 transition-colors"
        title="Open AI sidecar"
        aria-label="Open AI assistant"
      >
        <MessageSquare className="h-4 w-4" />
        <ChevronRight className="h-3 w-3" />
      </button>
    );
  }

  // ── Expanded panel ────────────────────────────────────────────────────────
  return (
    <div className="flex w-80 shrink-0 flex-col border-l border-border/60 bg-background">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium">AI Assistant</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleClear}
            title="Clear conversation"
            className="rounded p-1 text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            title="Collapse"
            className="rounded p-1 text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Grounded docs indicator */}
      {groundedDocs.length > 0 && (
        <div className="shrink-0 border-b border-border/40 bg-muted/20 px-3 py-1.5">
          <p className="text-[10px] text-muted-foreground">
            Grounded on {groundedDocs.length} doc{groundedDocs.length !== 1 ? "s" : ""}:{" "}
            {groundedDocs.map((d) => d.split("/").pop()).join(", ")}
          </p>
        </div>
      )}

      {/* Transcript */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
        {messages.length === 0 && !streaming && (
          <p className="text-center text-xs text-muted-foreground mt-8">
            Ask me anything about this campaign. I&apos;m grounded in your planning docs and recaps.
          </p>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex flex-col gap-1 ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[90%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/60 text-foreground"
              }`}
            >
              {msg.content || (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              )}
            </div>
          </div>
        ))}

        {error && (
          <p className="text-xs text-destructive text-center">{error}</p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-border/60 p-2">
        <div className="flex items-end gap-1.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about the campaign…"
            disabled={streaming}
            rows={2}
            className="flex-1 resize-none rounded-md border border-border/60 bg-muted/30 px-2.5 py-1.5 text-xs outline-none placeholder:text-muted-foreground focus:border-ring disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={streaming || !input.trim()}
            className="flex items-center justify-center rounded-md bg-primary p-2 text-primary-foreground disabled:opacity-50 hover:bg-primary/90 transition-colors"
            title="Send (Enter)"
          >
            {streaming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
