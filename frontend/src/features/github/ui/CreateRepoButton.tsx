"use client";

import { useState } from "react";
import { FolderGit2 } from "lucide-react";
import { githubApi } from "@/features/github/data/githubApi";
import { useGitHubStatus } from "@/features/github/application/useGitHubStatus";
import type { Project } from "@/features/projects/domain/types";
import { ApiError } from "@/shared/api/types";
import { Button } from "@/shared/ui/Button";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Input } from "@/shared/ui/Input";

type Props = {
  projectId: string;
  defaultName: string;
  onCreated: (project: Project) => void;
};

function sanitizeRepoName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "codespace-project"
  );
}

export function CreateRepoButton({ projectId, defaultName, onCreated }: Props) {
  const { status, isLoading } = useGitHubStatus();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(sanitizeRepoName(defaultName));
  const [isPrivate, setIsPrivate] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) return null;

  if (!status.connected) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => {
          window.location.href = githubApi.connectRedirectUrl();
        }}
      >
        <FolderGit2 className="h-3.5 w-3.5" />
        Connect GitHub
      </Button>
    );
  }

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const project = await githubApi.createRepo(projectId, {
        name: sanitizeRepoName(name),
        private: isPrivate,
      });
      onCreated(project);
      setOpen(false);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not create repository";
      setError(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <FolderGit2 className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Push to new repo</span>
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/70 p-4">
          <div className="w-full max-w-md space-y-3 rounded-xl border border-line bg-surface p-4 shadow-xl">
            <h2 className="text-sm font-medium text-fg">Create GitHub repository</h2>
            <label className="block text-xs text-muted">
              Repository name
              <Input
                className="mt-1"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-fg">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
              />
              Private repository
            </label>
            {error ? <ErrorState description={error} /> : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={pending || !sanitizeRepoName(name)}
                onClick={() => void submit()}
              >
                {pending ? "Creating…" : "Create & push"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
