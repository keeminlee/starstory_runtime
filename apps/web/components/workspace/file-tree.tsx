"use client";

import { useState, useEffect } from "react";
import { ChevronRight, ChevronDown, FileText, Folder, FolderOpen } from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────

export type TreeNode = {
  name: string;
  type: "file" | "dir";
  path: string;
  children?: TreeNode[];
};

type DocumentListItem = {
  path: string;
  title: string;
  doc_type: string;
  id: string | null;
};

type FileTreeProps = {
  /** Campaign slug — used to fetch the document list. */
  campaignSlug: string;
  /** Called when the user clicks a document node. Receives the relative path. */
  onSelect: (path: string) => void;
  /** Currently selected path — used for visual highlight. */
  selectedPath?: string | null;
};

// ── Build tree from flat document list ────────────────────────────────────

function buildTree(docs: DocumentListItem[]): TreeNode[] {
  const root: TreeNode[] = [];

  for (const doc of docs) {
    const segments = doc.path.replace(/\\/g, "/").split("/").filter(Boolean);
    let current = root;

    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      const isLast = i === segments.length - 1;
      const existingNode = current.find((n) => n.name === segment);

      if (isLast) {
        // File node
        if (!existingNode) {
          current.push({
            name: doc.title || segment,
            type: "file",
            path: doc.path,
          });
        }
      } else {
        // Directory node
        if (existingNode && existingNode.type === "dir") {
          current = existingNode.children!;
        } else {
          const dirNode: TreeNode = {
            name: segment,
            type: "dir",
            path: segments.slice(0, i + 1).join("/"),
            children: [],
          };
          current.push(dirNode);
          current = dirNode.children!;
        }
      }
    }
  }

  return root;
}

// ── Recursive node renderer ───────────────────────────────────────────────

type TreeNodeProps = {
  node: TreeNode;
  depth: number;
  expanded: Set<string>;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
  selectedPath?: string | null;
};

function TreeNodeView({
  node,
  depth,
  expanded,
  onToggle,
  onSelect,
  selectedPath,
}: TreeNodeProps) {
  const isExpanded = expanded.has(node.path);
  const isSelected = node.type === "file" && selectedPath === node.path;
  const indent = depth * 12;

  if (node.type === "dir") {
    return (
      <div>
        <button
          type="button"
          onClick={() => onToggle(node.path)}
          style={{ paddingLeft: `${indent + 8}px` }}
          className="flex w-full items-center gap-1.5 py-1 pr-2 text-left text-sm text-muted-foreground hover:bg-accent/40 hover:text-foreground"
        >
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          )}
          {isExpanded ? (
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          ) : (
            <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          )}
          <span className="truncate font-medium">{node.name}</span>
        </button>
        {isExpanded && node.children && (
          <div>
            {node.children.map((child) => (
              <TreeNodeView
                key={child.path}
                node={child}
                depth={depth + 1}
                expanded={expanded}
                onToggle={onToggle}
                onSelect={onSelect}
                selectedPath={selectedPath}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // File node — only .md files are clickable
  const isMd = node.path.endsWith(".md");

  return (
    <button
      type="button"
      onClick={() => isMd && onSelect(node.path)}
      style={{ paddingLeft: `${indent + 8 + 16}px` }}
      className={[
        "flex w-full items-center gap-1.5 py-1 pr-2 text-left text-sm",
        isMd ? "cursor-pointer hover:bg-accent/40 hover:text-foreground" : "cursor-default opacity-50",
        isSelected ? "bg-accent text-foreground font-medium" : "text-muted-foreground",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <FileText className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{node.name}</span>
    </button>
  );
}

// ── FileTree ──────────────────────────────────────────────────────────────

export function FileTree({ campaignSlug, onSelect, selectedPath }: FileTreeProps) {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/campaigns/${campaignSlug}/documents`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load documents (${res.status})`);
        return res.json() as Promise<{ documents: DocumentListItem[] }>;
      })
      .then(({ documents }) => {
        if (cancelled) return;
        const built = buildTree(documents);
        setTree(built);
        // Auto-expand all top-level folders on first load
        const topDirs = built
          .filter((n) => n.type === "dir")
          .map((n) => n.path);
        setExpanded(new Set(topDirs));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load documents");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [campaignSlug]);

  function handleToggle(path: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 text-sm text-muted-foreground">
        Loading files…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (tree.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 text-center text-sm text-muted-foreground">
        No documents yet. Create one to get started.
      </div>
    );
  }

  return (
    <nav aria-label="Campaign files" className="flex flex-col py-2">
      {tree.map((node) => (
        <TreeNodeView
          key={node.path}
          node={node}
          depth={0}
          expanded={expanded}
          onToggle={handleToggle}
          onSelect={onSelect}
          selectedPath={selectedPath}
        />
      ))}
    </nav>
  );
}
