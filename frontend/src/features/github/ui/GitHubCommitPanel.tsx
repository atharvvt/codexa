"use client";

import { useEffect, useState } from "react";
import { FolderGit2, GitBranch, GitCommitHorizontal, X } from "lucide-react";
import { githubApi } from "@/features/github/data/githubApi";
import type { GitHubChanges } from "@/features/github/domain/types";
import { useGitHubStatus } from "@/features/github/application/useGitHubStatus";
import { ApiError } from "@/shared/api/types";
import { Button } from "@/shared/ui/Button";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Input } from "@/shared/ui/Input";
import { Spinner } from "@/shared/ui/Spinner";

type Props = {
  projectId: string;
  owner: string;
  repo: string;
  branch: string;
  onBranchChange?: (branch: string) => void;
};

export function GitHubCommitPanel({
  projectId,
  owner,
  repo,
  branch,
  onBranchChange,
}: Props) {
  const { status, isLoading: statusLoading } = useGitHubStatus();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [newBranch, setNewBranch] = useState("");
  const [targetBranch, setTargetBranch] = useState(branch);
  const [changes, setChanges] = useState<GitHubChanges | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loadingChanges, setLoadingChanges] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setTargetBranch(branch);
  }, [branch]);

  async function loadChanges() {
    setLoadingChanges(true);
    setError(null);
    try {
      setChanges(await githubApi.listChanges(projectId));
    } catch (err) {
      setChanges(null);
      setError(err instanceof ApiError ? err.message : "Could not load changes");
    } finally {
      setLoadingChanges(false);
    }
  }

  async function openPanel() {
    setOpen(true);
    setInfo(null);
    setMessage("");
    setNewBranch("");
    await loadChanges();
  }

  async function createBranch() {
    const name = newBranch.trim();
    if (!name) return;
    setPending(true);
    setError(null);
    setInfo(null);
    try {
      const result = await githubApi.createBranch(projectId, { name, checkout: true });
      setTargetBranch(result.name);
      onBranchChange?.(result.name);
      setNewBranch("");
      setInfo(`Branch ${result.name} created and checked out.`);
      await loadChanges();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create branch");
    } finally {
      setPending(false);
    }
  }

  async function commit() {
    const msg = message.trim();
    if (!msg) {
      setError("Commit message is required");
      return;
    }
    setPending(true);
    setError(null);
    setInfo(null);
    try {
      const result = await githubApi.commit(projectId, {
        message: msg,
        branch: targetBranch || undefined,
      });
      onBranchChange?.(result.branch);
      setInfo(`Pushed ${result.sha.slice(0, 7)} to ${result.branch}.`);
      setMessage("");
      await loadChanges();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Commit failed";
      setError(msg);
    } finally {
      setPending(false);
    }
  }

  if (statusLoading) return null;

  if (!status.connected) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        title="Connect GitHub to commit"
        onClick={() => {
          window.location.href = githubApi.connectRedirectUrl();
        }}
      >
        <FolderGit2 className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Connect to commit</span>
      </Button>
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        title={`${owner}/${repo}@${branch}`}
        onClick={() => void openPanel()}
      >
        <GitCommitHorizontal className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Commit</span>
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/70 p-4">
          <div className="w-full max-w-lg rounded-xl border border-line bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <h2 className="text-sm font-medium text-fg">Commit to GitHub</h2>
                <p className="text-xs text-muted">
                  {owner}/{repo} · {targetBranch}
                </p>
              </div>
              <button
                type="button"
                className="rounded p-1 text-muted hover:bg-elevated hover:text-fg"
                aria-label="Close"
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <label className="block text-xs text-muted">
                Commit message
                <Input
                  className="mt-1"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your changes"
                  maxLength={1000}
                />
              </label>

              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <label className="block text-xs text-muted">
                  New branch (optional)
                  <Input
                    className="mt-1"
                    value={newBranch}
                    onChange={(e) => setNewBranch(e.target.value)}
                    placeholder="feature/my-change"
                  />
                </label>
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={pending || !newBranch.trim()}
                    onClick={() => void createBranch()}
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    Create
                  </Button>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-muted">
                  <span>Changes</span>
                  <button
                    type="button"
                    className="hover:text-fg"
                    onClick={() => void loadChanges()}
                  >
                    Refresh
                  </button>
                </div>
                {loadingChanges ? <Spinner /> : null}
                {!loadingChanges && changes && changes.changes.length === 0 ? (
                  <p className="rounded-md border border-line bg-elevated px-3 py-2 text-sm text-muted">
                    No differences vs {changes.branch}.
                  </p>
                ) : null}
                {!loadingChanges && changes && changes.changes.length > 0 ? (
                  <ul className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-line p-2 text-sm">
                    {changes.changes.map((c) => (
                      <li key={`${c.status}:${c.path}`} className="flex gap-2">
                        <span
                          className={
                            c.status === "added"
                              ? "text-success"
                              : c.status === "deleted"
                                ? "text-danger"
                                : "text-accent"
                          }
                        >
                          {c.status === "added" ? "A" : c.status === "deleted" ? "D" : "M"}
                        </span>
                        <span className="truncate text-fg">{c.path}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {error ? <ErrorState description={error} /> : null}
              {info ? (
                <p className="rounded-md border border-line bg-elevated px-3 py-2 text-sm text-fg">
                  {info}
                </p>
              ) : null}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                  Close
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={pending || !message.trim()}
                  onClick={() => void commit()}
                >
                  {pending ? "Working…" : "Commit & push"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
