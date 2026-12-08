"use client";

import { useState } from "react";
import Link from "next/link";
import { FileCode, Globe, Lock, Pencil, Trash2 } from "lucide-react";
import type { ProjectSummary } from "@/features/projects/domain/types";
import type { Visibility } from "@/shared/types/common";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";

type Props = {
  project: ProjectSummary;
  isPending: boolean;
  onRename: (name: string) => void;
  onVisibility: (visibility: Visibility) => void;
  onDelete: () => void;
};

export function ProjectCard({ project, isPending, onRename, onVisibility, onDelete }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(project.name);

  function submitRename(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed && trimmed !== project.name) onRename(trimmed);
    setIsEditing(false);
  }

  const isPublic = project.visibility === "public";
  const nextVisibility: Visibility = isPublic ? "private" : "public";

  return (
    <li className="group flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 transition-colors hover:border-muted/40">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-elevated text-accent">
        <FileCode className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        {isEditing ? (
          <form onSubmit={submitRename} className="flex gap-2">
            <Input
              autoFocus
              className="h-8"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={150}
            />
            <Button type="submit" variant="secondary" size="sm" className="h-8">
              Save
            </Button>
            <Button size="sm" variant="ghost" className="h-8" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
          </form>
        ) : (
          <Link href={`/compiler/${project.id}`} className="block">
            <div className="truncate font-medium text-fg group-hover:text-accent">
              {project.name}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              {isPublic ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              {project.visibility}
              {project.github_owner && project.github_repo ? (
                <>
                  · {project.github_owner}/{project.github_repo}
                  {project.github_branch ? `@${project.github_branch}` : null}
                </>
              ) : null}
              · updated {new Date(project.updated_at).toLocaleString()}
            </div>
          </Link>
        )}
      </div>
      {!isEditing ? (
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            title="Rename"
            aria-label="Rename"
            disabled={isPending}
            onClick={() => setIsEditing(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => onVisibility(nextVisibility)}
          >
            {isPublic ? <Lock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
            Make {nextVisibility}
          </Button>
          <Button
            variant="danger"
            size="icon"
            title="Delete"
            aria-label="Delete"
            disabled={isPending}
            onClick={() => {
              if (window.confirm(`Delete "${project.name}"? This cannot be undone.`)) onDelete();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}
    </li>
  );
}
