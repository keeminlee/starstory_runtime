"use client";

// EntityTagger — Forge sub-step 5.2
// Wraps a textarea and intercepts @ keystrokes to show an entity mention picker.
// When the user types @letters, a floating dropdown shows matching campaign entities
// (prefix search). Selecting an entity inserts @{entity-name} at the cursor.
// A "Create new entity" option opens an inline form capturing:
//   name, type (PC/NPC/location/faction/item), revealed_description, hidden_description.
// On form save, POSTs to /api/campaigns/[campaignSlug]/entities, then inserts the mention.

import {
  useState,
  useRef,
  useCallback,
  useEffect,
  type KeyboardEvent,
  type ChangeEvent,
} from "react";
import { Loader2, Plus, X } from "lucide-react";
import type { Entity, EntityType } from "@/lib/types/campaign";

// ── types ──────────────────────────────────────────────────────────────────

type EntityTaggerProps = {
  campaignSlug: string;
  /** Document id for creating entity_mentions rows. */
  documentId: string | null;
  /** Session id for creating entity_mentions rows. */
  sessionId: string | null;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
};

type PickerState =
  | { open: false }
  | {
      open: true;
      query: string;
      /** Cursor offset where @ was typed — used to splice the insertion. */
      atOffset: number;
    };

type CreateFormState = {
  open: false;
} | {
  open: true;
  name: string;
  type: EntityType;
  revealed_description: string;
  hidden_description: string;
  saving: boolean;
  error: string | null;
};

const ENTITY_TYPES: EntityType[] = ["PC", "NPC", "location", "faction", "item"];

// ── component ───────────────────────────────────────────────────────────────

export function EntityTagger({
  campaignSlug,
  documentId,
  sessionId,
  value,
  onChange,
  placeholder = "Start typing… use @ to mention an entity",
  className = "",
}: EntityTaggerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  const [entities, setEntities] = useState<Entity[]>([]);
  const [entitiesLoaded, setEntitiesLoaded] = useState(false);
  const [picker, setPicker] = useState<PickerState>({ open: false });
  const [createForm, setCreateForm] = useState<CreateFormState>({ open: false });
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [postingMention, setPostingMention] = useState(false);

  // Load entity list once on mount (campaign-scoped, no session filter here).
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/campaigns/${campaignSlug}/entities`)
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { entities: Entity[] };
        if (!cancelled) {
          setEntities(data.entities);
          setEntitiesLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setEntitiesLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [campaignSlug]);

  // Filtered entities based on current @ query (prefix match, case-insensitive).
  const filtered = picker.open
    ? entities.filter((e) =>
        e.name.toLowerCase().startsWith(picker.query.toLowerCase()),
      )
    : [];

  // Reset selected index when filtered list changes.
  useEffect(() => {
    setSelectedIdx(0);
  }, [picker.open ? picker.query : null]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── textarea change handler ──────────────────────────────────────────────

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value;
      onChange(newValue);

      const cursorPos = e.target.selectionStart ?? newValue.length;
      const textUpToCursor = newValue.slice(0, cursorPos);

      // Find the last @ before cursor that isn't inside an existing @{...} token.
      const atMatch = textUpToCursor.match(/@([^@{\s]*)$/);
      if (atMatch) {
        const atOffset = cursorPos - atMatch[0].length;
        setPicker({ open: true, query: atMatch[1], atOffset });
      } else {
        setPicker({ open: false });
      }
    },
    [onChange],
  );

  // ── keyboard navigation in picker ───────────────────────────────────────

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (!picker.open) return;

      const itemCount = filtered.length + 1; // +1 for "Create new"

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => (i + 1) % itemCount);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => (i - 1 + itemCount) % itemCount);
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (selectedIdx < filtered.length) {
          void selectEntity(filtered[selectedIdx]);
        } else {
          openCreateForm(picker.query);
        }
      } else if (e.key === "Escape") {
        setPicker({ open: false });
      }
    },
    [picker, filtered, selectedIdx], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // ── insert mention into text ─────────────────────────────────────────────

  function insertMention(entity: Entity) {
    if (!picker.open) return;
    const token = `@{${entity.name}}`;
    const before = value.slice(0, picker.atOffset);
    // Remove everything from @ up to current cursor.
    const textarea = textareaRef.current;
    const cursorPos = textarea?.selectionStart ?? value.length;
    const after = value.slice(cursorPos);
    const newValue = before + token + after;
    onChange(newValue);
    setPicker({ open: false });

    // Restore cursor position after the inserted token.
    requestAnimationFrame(() => {
      if (textarea) {
        const pos = picker.atOffset + token.length;
        textarea.setSelectionRange(pos, pos);
        textarea.focus();
      }
    });
  }

  // ── post entity_mentions row ─────────────────────────────────────────────

  async function postMention(entityId: string): Promise<void> {
    if (!documentId && !sessionId) return;
    setPostingMention(true);
    try {
      await fetch(
        `/api/campaigns/${campaignSlug}/entities/${entityId}/mentions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            document_id: documentId,
            session_id: sessionId,
            mention_kind: "planning",
          }),
        },
      );
    } finally {
      setPostingMention(false);
    }
  }

  async function selectEntity(entity: Entity): Promise<void> {
    insertMention(entity);
    await postMention(entity.id);
  }

  // ── create-new entity form ───────────────────────────────────────────────

  function openCreateForm(prefill: string) {
    setPicker({ open: false });
    setCreateForm({
      open: true,
      name: prefill,
      type: "NPC",
      revealed_description: "",
      hidden_description: "",
      saving: false,
      error: null,
    });
  }

  async function handleCreateSave(): Promise<void> {
    if (!createForm.open) return;
    const { name, type, revealed_description, hidden_description } = createForm;
    if (!name.trim()) {
      setCreateForm({ ...createForm, error: "Name is required" });
      return;
    }
    setCreateForm({ ...createForm, saving: true, error: null });
    try {
      const res = await fetch(`/api/campaigns/${campaignSlug}/entities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type,
          revealed_description: revealed_description.trim() || null,
          hidden_description: hidden_description.trim() || null,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? `Failed to create entity (${res.status})`);
      }
      const data = (await res.json()) as { entity: Entity };
      const newEntity = data.entity;
      setEntities((prev) => [...prev, newEntity]);
      setCreateForm({ open: false });
      // Insert token and post mention.
      insertMention(newEntity);
      await postMention(newEntity.id);
    } catch (err: unknown) {
      setCreateForm({
        ...createForm,
        saving: false,
        error: err instanceof Error ? err.message : "Failed to create entity",
      });
    }
  }

  // ── render ───────────────────────────────────────────────────────────────

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        placeholder={placeholder}
        className={`flex-1 resize-none bg-background p-4 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground ${className}`}
      />

      {/* Mention picker dropdown */}
      {picker.open && (
        <div
          ref={pickerRef}
          className="absolute left-4 z-50 max-h-48 w-64 overflow-y-auto rounded-md border border-border bg-popover shadow-md"
          style={{ bottom: "calc(100% - 2.5rem)" }}
        >
          {!entitiesLoaded ? (
            <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Loading…
            </div>
          ) : (
            <>
              {filtered.map((entity, idx) => (
                <button
                  key={entity.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void selectEntity(entity);
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-accent ${
                    idx === selectedIdx ? "bg-accent" : ""
                  }`}
                >
                  <span className="shrink-0 rounded bg-muted px-1 py-0.5 text-xs font-mono text-muted-foreground">
                    {entity.type}
                  </span>
                  <span className="truncate">{entity.name}</span>
                </button>
              ))}

              {/* Create new entity option */}
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  openCreateForm(picker.query);
                }}
                className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-primary hover:bg-accent ${
                  selectedIdx === filtered.length ? "bg-accent" : ""
                }`}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Create &ldquo;{picker.query || "new entity"}&rdquo;
                </span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Inline create-entity form */}
      {createForm.open && (
        <div className="absolute inset-x-0 bottom-0 z-50 border-t border-border bg-card p-4 shadow-lg">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium">New entity</span>
            <button
              type="button"
              onClick={() => setCreateForm({ open: false })}
              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2">
            {/* Name */}
            <input
              type="text"
              placeholder="Name"
              value={createForm.name}
              onChange={(e) =>
                setCreateForm({ ...createForm, name: e.target.value })
              }
              className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-ring"
            />

            {/* Type */}
            <select
              value={createForm.type}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  type: e.target.value as EntityType,
                })
              }
              className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-ring"
            >
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Revealed description */}
            <textarea
              placeholder="Revealed description (shown to players)"
              value={createForm.revealed_description}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  revealed_description: e.target.value,
                })
              }
              rows={2}
              className="w-full resize-none rounded-md border border-border bg-background px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-ring"
            />

            {/* Hidden description — clearly labeled DM-only */}
            <textarea
              placeholder="Hidden description — DM-only, not shown to players"
              value={createForm.hidden_description}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  hidden_description: e.target.value,
                })
              }
              rows={2}
              className="w-full resize-none rounded-md border border-border bg-background px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-ring placeholder:italic placeholder:text-amber-600/70"
            />

            {createForm.error && (
              <p className="text-xs text-destructive">{createForm.error}</p>
            )}

            <button
              type="button"
              onClick={() => void handleCreateSave()}
              disabled={createForm.saving}
              className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50 hover:bg-primary/90 transition-colors"
            >
              {createForm.saving && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              {createForm.saving ? "Creating…" : "Create & insert"}
            </button>
          </div>
        </div>
      )}

      {postingMention && (
        <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-muted px-2 py-1 text-xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          Saving mention…
        </div>
      )}
    </div>
  );
}
