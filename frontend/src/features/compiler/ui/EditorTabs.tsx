"use client";

import { useRef, useState } from "react";
import { FileCode, Plus, X } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export type EditorTab = {
  id: string;
  label: string;
  /** Marks the file that Run executes. */
  isEntry?: boolean;
};

type Props = {
  tabs: EditorTab[];
  activeId?: string;
  onSelect?: (id: string) => void;
  /** Close removes the tab from the bar; the file stays in the explorer. */
  onClose?: (id: string) => void;
  /** Shows a "+" control that creates a file with the typed name. */
  onAdd?: (name: string) => void;
  pending?: boolean;
};

export function EditorTabs({
  tabs,
  activeId,
  onSelect,
  onClose,
  onAdd,
  pending = false,
}: Props) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState("");
  // Enter submits and then the input blurs on unmount; only the first should create a file.
  const done = useRef(false);
  const canClose = Boolean(onClose) && tabs.length > 1;

  function startAdd() {
    done.current = false;
    setIsAdding(true);
  }

  function finishAdd() {
    if (done.current) return;
    done.current = true;
    const trimmed = name.trim();
    if (trimmed) onAdd?.(trimmed);
    setName("");
    setIsAdding(false);
  }

  return (
    <div className="flex h-full min-w-0 overflow-x-auto [scrollbar-width:none]">
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <div
            key={tab.id}
            className={cn(
              "group flex h-full shrink-0 items-center gap-1.5 border-r border-line pl-3 text-sm transition-colors",
              canClose ? "pr-1" : "pr-3",
              active ? "bg-elevated/60 text-fg" : "text-muted hover:text-fg",
            )}
          >
            <button
              type="button"
              onClick={() => onSelect?.(tab.id)}
              onAuxClick={(e) => {
                if (e.button === 1 && canClose) {
                  e.preventDefault();
                  onClose?.(tab.id);
                }
              }}
              title={tab.isEntry ? `${tab.label} (entrypoint)` : tab.label}
              className={cn(
                "flex h-full min-w-0 items-center gap-2",
                !onSelect && "cursor-default",
              )}
            >
              <FileCode className={cn("h-4 w-4 shrink-0", active ? "text-accent" : "text-muted")} />
              <span className="truncate">{tab.label}</span>
              {tab.isEntry && tabs.length > 1 ? (
                <span className="rounded bg-accent/15 px-1 text-[10px] font-medium text-accent">
                  main
                </span>
              ) : null}
              {active && pending ? (
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="Saving" />
              ) : null}
            </button>
            {canClose ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose?.(tab.id);
                }}
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted hover:bg-elevated hover:text-fg",
                  active ? "opacity-80" : "opacity-0 group-hover:opacity-80 focus-visible:opacity-80",
                )}
                title={`Close ${tab.label}`}
                aria-label={`Close ${tab.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        );
      })}
      {onAdd ? (
        isAdding ? (
          <form
            className="flex items-center px-2"
            onSubmit={(e) => {
              e.preventDefault();
              finishAdd();
            }}
          >
            <input
              autoFocus
              aria-label="New file name"
              value={name}
              placeholder="utils.py"
              maxLength={255}
              onChange={(e) => setName(e.target.value)}
              onBlur={finishAdd}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  done.current = true;
                  setName("");
                  setIsAdding(false);
                }
              }}
              className="h-7 w-28 rounded-md border border-accent/60 bg-elevated px-2 text-xs text-fg outline-none"
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={startAdd}
            className="flex h-full shrink-0 items-center px-2.5 text-muted hover:text-fg"
            title="New file"
            aria-label="New file"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        )
      ) : null}
    </div>
  );
}
