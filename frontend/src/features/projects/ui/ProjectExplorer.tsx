"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, FileCode, Folder, FolderOpen, Pencil, Plus, Star, Trash2 } from "lucide-react";
import {
  ancestorDirs,
  basename,
  buildFileTree,
  type TreeDir,
  type TreeNode,
} from "@/features/projects/domain/fileTree";
import type { ProjectFile } from "@/features/projects/domain/types";
import { cn } from "@/shared/lib/cn";

type Props = {
  projectName: string;
  files: ProjectFile[];
  activeId?: string;
  canEdit: boolean;
  error?: string | null;
  onSelect: (fileId: string) => void;
  onAdd: (name: string) => void;
  onRename: (fileId: string, name: string) => void;
  onDelete: (fileId: string) => void;
  onSetEntrypoint: (fileId: string) => void;
  footer?: React.ReactNode;
};

export function ProjectExplorer({
  projectName,
  files,
  activeId,
  canEdit,
  error,
  onSelect,
  onAdd,
  onRename,
  onDelete,
  onSetEntrypoint,
  footer,
}: Props) {
  const tree = useMemo(() => buildFileTree(files), [files]);
  const [rootOpen, setRootOpen] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [isAdding, setIsAdding] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);

  const activePath = files.find((f) => f.id === activeId)?.file_path;
  const treeKey = useMemo(
    () =>
      files
        .map((f) => f.file_path)
        .sort()
        .join("|"),
    [files],
  );

  // Expand every folder when the project's file set changes.
  useEffect(() => {
    const dirs = new Set<string>();
    const walk = (nodes: typeof tree) => {
      for (const n of nodes) {
        if (n.kind === "dir") {
          dirs.add(n.path);
          walk(n.children);
        }
      }
    };
    walk(tree);
    setExpanded(dirs);
    // tree is derived from the same files as treeKey
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-expand on file-set changes
  }, [treeKey]);

  // Always reveal the active file's parent folders.
  useEffect(() => {
    if (!activePath) return;
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const dir of ancestorDirs(activePath)) next.add(dir);
      return next;
    });
  }, [activePath]);

  function toggleDir(path: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-line bg-surface xl:flex">
      <div className="flex h-10 items-center justify-between px-3">
        <span className="text-xs font-medium uppercase tracking-wider text-muted">Explorer</span>
        {canEdit ? (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="rounded p-1 text-muted hover:bg-elevated hover:text-fg"
            title="New file"
            aria-label="New file"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      <div className="flex-1 overflow-y-auto px-1.5 text-sm">
        <button
          type="button"
          onClick={() => setRootOpen((v) => !v)}
          className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-fg hover:bg-elevated"
        >
          {rootOpen ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted" />
          )}
          {rootOpen ? (
            <FolderOpen className="h-4 w-4 shrink-0 text-muted" />
          ) : (
            <Folder className="h-4 w-4 shrink-0 text-muted" />
          )}
          <span className="truncate">{projectName}</span>
        </button>

        {rootOpen ? (
          <ul>
            {tree.map((node) => (
              <TreeItem
                key={node.kind === "dir" ? `dir:${node.path}` : node.file.id}
                node={node}
                depth={1}
                expanded={expanded}
                activeId={activeId}
                canEdit={canEdit}
                renamingId={renamingId}
                onToggleDir={toggleDir}
                onSelect={onSelect}
                onRename={onRename}
                onDelete={onDelete}
                onSetEntrypoint={onSetEntrypoint}
                onStartRename={setRenamingId}
              />
            ))}
            {isAdding ? (
              <li style={{ paddingLeft: 12 }}>
                <NameInput
                  initial=""
                  placeholder="src/utils.py"
                  onSubmit={(name) => {
                    setIsAdding(false);
                    onAdd(name);
                  }}
                  onCancel={() => setIsAdding(false)}
                />
              </li>
            ) : null}
          </ul>
        ) : null}
        {error ? <p className="mt-2 px-1.5 text-xs text-danger">{error}</p> : null}
      </div>
      {footer ? <div className="border-t border-line p-2">{footer}</div> : null}
    </aside>
  );
}

function TreeItem({
  node,
  depth,
  expanded,
  activeId,
  canEdit,
  renamingId,
  onToggleDir,
  onSelect,
  onRename,
  onDelete,
  onSetEntrypoint,
  onStartRename,
}: {
  node: TreeNode;
  depth: number;
  expanded: Set<string>;
  activeId?: string;
  canEdit: boolean;
  renamingId: string | null;
  onToggleDir: (path: string) => void;
  onSelect: (fileId: string) => void;
  onRename: (fileId: string, name: string) => void;
  onDelete: (fileId: string) => void;
  onSetEntrypoint: (fileId: string) => void;
  onStartRename: (id: string | null) => void;
}) {
  const pad = depth * 12;

  if (node.kind === "dir") {
    return (
      <DirRow
        node={node}
        depth={depth}
        pad={pad}
        open={expanded.has(node.path)}
        expanded={expanded}
        activeId={activeId}
        canEdit={canEdit}
        renamingId={renamingId}
        onToggleDir={onToggleDir}
        onSelect={onSelect}
        onRename={onRename}
        onDelete={onDelete}
        onSetEntrypoint={onSetEntrypoint}
        onStartRename={onStartRename}
      />
    );
  }

  const file = node.file;
  if (renamingId === file.id) {
    return (
      <li style={{ paddingLeft: pad }}>
        <NameInput
          initial={basename(file.file_path) || file.file_name}
          onSubmit={(name) => {
            onStartRename(null);
            if (name !== basename(file.file_path)) onRename(file.id, name);
          }}
          onCancel={() => onStartRename(null)}
        />
      </li>
    );
  }

  return (
    <li className="group relative" style={{ paddingLeft: pad }}>
      <button
        type="button"
        onClick={() => onSelect(file.id)}
        className={cn(
          "flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left",
          file.id === activeId ? "bg-accent/10 text-fg" : "text-muted hover:bg-elevated hover:text-fg",
        )}
      >
        <FileCode className={cn("h-4 w-4 shrink-0", file.id === activeId && "text-accent")} />
        <span className="truncate">{node.name}</span>
        {file.is_entrypoint ? (
          <Star className="h-3 w-3 shrink-0 fill-accent text-accent" aria-label="Entrypoint" />
        ) : null}
      </button>
      {canEdit ? (
        <div className="absolute right-1 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded bg-surface group-hover:flex">
          {!file.is_entrypoint ? (
            <IconAction label="Set as entrypoint" onClick={() => onSetEntrypoint(file.id)}>
              <Star className="h-3 w-3" />
            </IconAction>
          ) : null}
          <IconAction label="Rename" onClick={() => onStartRename(file.id)}>
            <Pencil className="h-3 w-3" />
          </IconAction>
          {!file.is_entrypoint ? (
            <IconAction
              label="Delete"
              danger
              onClick={() => {
                if (window.confirm(`Delete ${file.file_path}?`)) onDelete(file.id);
              }}
            >
              <Trash2 className="h-3 w-3" />
            </IconAction>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function DirRow({
  node,
  depth,
  pad,
  open,
  expanded,
  activeId,
  canEdit,
  renamingId,
  onToggleDir,
  onSelect,
  onRename,
  onDelete,
  onSetEntrypoint,
  onStartRename,
}: {
  node: TreeDir;
  depth: number;
  pad: number;
  open: boolean;
  expanded: Set<string>;
  activeId?: string;
  canEdit: boolean;
  renamingId: string | null;
  onToggleDir: (path: string) => void;
  onSelect: (fileId: string) => void;
  onRename: (fileId: string, name: string) => void;
  onDelete: (fileId: string) => void;
  onSetEntrypoint: (fileId: string) => void;
  onStartRename: (id: string | null) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onToggleDir(node.path)}
        className="flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-muted hover:bg-elevated hover:text-fg"
        style={{ paddingLeft: pad + 6 }}
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        )}
        {open ? (
          <FolderOpen className="h-4 w-4 shrink-0" />
        ) : (
          <Folder className="h-4 w-4 shrink-0" />
        )}
        <span className="truncate text-fg">{node.name}</span>
      </button>
      {open ? (
        <ul>
          {node.children.map((child) => (
            <TreeItem
              key={child.kind === "dir" ? `dir:${child.path}` : child.file.id}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              activeId={activeId}
              canEdit={canEdit}
              renamingId={renamingId}
              onToggleDir={onToggleDir}
              onSelect={onSelect}
              onRename={onRename}
              onDelete={onDelete}
              onSetEntrypoint={onSetEntrypoint}
              onStartRename={onStartRename}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function IconAction({
  label,
  danger = false,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "rounded p-1 text-muted hover:bg-elevated",
        danger ? "hover:text-danger" : "hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function NameInput({
  initial,
  placeholder,
  onSubmit,
  onCancel,
}: {
  initial: string;
  placeholder?: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (trimmed) onSubmit(trimmed);
        else onCancel();
      }}
    >
      <input
        autoFocus
        value={name}
        placeholder={placeholder}
        maxLength={255}
        onChange={(e) => setName(e.target.value)}
        onBlur={onCancel}
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
        className="my-0.5 w-full rounded-md border border-accent/60 bg-elevated px-1.5 py-1 text-sm text-fg outline-none"
      />
    </form>
  );
}
