"use client";

import { useState } from "react";
import { ChevronDown, FileCode, Folder, Pencil, Plus, Star, Trash2 } from "lucide-react";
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
  const [isAdding, setIsAdding] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);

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
        <div className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-fg">
          <ChevronDown className="h-3.5 w-3.5 text-muted" />
          <Folder className="h-4 w-4 text-muted" />
          <span className="truncate">{projectName}</span>
        </div>
        <ul className="ml-3">
          {files.map((file) =>
            renamingId === file.id ? (
              <li key={file.id}>
                <NameInput
                  initial={file.file_name}
                  onSubmit={(name) => {
                    setRenamingId(null);
                    if (name !== file.file_name) onRename(file.id, name);
                  }}
                  onCancel={() => setRenamingId(null)}
                />
              </li>
            ) : (
              <li key={file.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelect(file.id)}
                  className={cn(
                    "flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left",
                    file.id === activeId
                      ? "bg-accent/10 text-fg"
                      : "text-muted hover:bg-elevated hover:text-fg",
                  )}
                >
                  <FileCode
                    className={cn("h-4 w-4 shrink-0", file.id === activeId && "text-accent")}
                  />
                  <span className="truncate">{file.file_name}</span>
                  {file.is_entrypoint ? (
                    <Star
                      className="h-3 w-3 shrink-0 fill-accent text-accent"
                      aria-label="Entrypoint"
                    />
                  ) : null}
                </button>
                {canEdit ? (
                  <div className="absolute right-1 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded bg-surface group-hover:flex">
                    {!file.is_entrypoint ? (
                      <IconAction label="Set as entrypoint" onClick={() => onSetEntrypoint(file.id)}>
                        <Star className="h-3 w-3" />
                      </IconAction>
                    ) : null}
                    <IconAction label="Rename" onClick={() => setRenamingId(file.id)}>
                      <Pencil className="h-3 w-3" />
                    </IconAction>
                    {!file.is_entrypoint ? (
                      <IconAction
                        label="Delete"
                        danger
                        onClick={() => {
                          if (window.confirm(`Delete ${file.file_name}?`)) onDelete(file.id);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </IconAction>
                    ) : null}
                  </div>
                ) : null}
              </li>
            ),
          )}
          {isAdding ? (
            <li>
              <NameInput
                initial=""
                placeholder="utils.py"
                onSubmit={(name) => {
                  setIsAdding(false);
                  onAdd(name);
                }}
                onCancel={() => setIsAdding(false)}
              />
            </li>
          ) : null}
        </ul>
        {error ? <p className="mt-2 px-1.5 text-xs text-danger">{error}</p> : null}
      </div>
      {footer ? <div className="border-t border-line p-2">{footer}</div> : null}
    </aside>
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
