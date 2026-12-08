"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { githubApi } from "@/features/github/data/githubApi";
import { useGitHubRepos } from "@/features/github/application/useGitHubRepos";
import type { GitHubRepo } from "@/features/github/domain/types";
import { ApiError } from "@/shared/api/types";
import { Button } from "@/shared/ui/Button";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Input } from "@/shared/ui/Input";
import { Spinner } from "@/shared/ui/Spinner";

type Props = {
  open: boolean;
  onClose: () => void;
  onImported?: () => void;
};

export function ImportRepoPanel({ open, onClose, onImported }: Props) {
  const router = useRouter();
  const { repos, error, isLoading, refresh } = useGitHubRepos(open);
  const [selected, setSelected] = useState<GitHubRepo | null>(null);
  const [branch, setBranch] = useState("");
  const [path, setPath] = useState("");
  const [pending, setPending] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  if (!open) return null;

  async function handleImport() {
    if (!selected) return;
    setPending(true);
    setImportError(null);
    try {
      const project = await githubApi.importRepo({
        owner: selected.owner,
        repo: selected.name,
        branch: branch.trim() || selected.default_branch,
        path: path.trim() || null,
      });
      onImported?.();
      onClose();
      router.push(`/compiler/${project.id}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Import failed";
      setImportError(msg);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mb-4 rounded-lg border border-line bg-surface p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-fg">Import from GitHub</h2>
          <p className="mt-0.5 text-xs text-muted">
            Creates a private CodeSpace project. Run includes all project files when there are two or more.
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>

      {isLoading ? <Spinner /> : null}
      {error ? (
        <div className="mb-3 space-y-2">
          <ErrorState description={error} />
          <Button type="button" variant="secondary" size="sm" onClick={() => void refresh()}>
            Retry
          </Button>
        </div>
      ) : null}

      {!isLoading && !error && repos.length === 0 ? (
        <p className="text-sm text-muted">No repositories found for this account.</p>
      ) : null}

      {!isLoading && repos.length > 0 ? (
        <ul className="mb-3 max-h-56 space-y-1 overflow-y-auto rounded-md border border-line">
          {repos.map((repo) => {
            const active = selected?.full_name === repo.full_name;
            return (
              <li key={repo.full_name}>
                <button
                  type="button"
                  className={`flex w-full items-start gap-2 px-3 py-2 text-left text-sm transition-colors ${
                    active ? "bg-accent/15 text-fg" : "text-fg hover:bg-elevated"
                  }`}
                  onClick={() => {
                    setSelected(repo);
                    setBranch(repo.default_branch);
                    setPath("");
                  }}
                >
                  <span className="min-w-0 flex-1 truncate font-medium">{repo.full_name}</span>
                  {repo.private ? (
                    <span className="shrink-0 text-xs text-muted">private</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {selected ? (
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <label className="block text-xs text-muted">
            Branch
            <Input
              className="mt-1"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder={selected.default_branch}
            />
          </label>
          <label className="block text-xs text-muted">
            Path (optional subdirectory)
            <Input
              className="mt-1"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="e.g. src"
            />
          </label>
        </div>
      ) : null}

      {importError ? <ErrorState description={importError} /> : null}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          disabled={!selected || pending}
          onClick={() => void handleImport()}
        >
          {pending ? "Importing…" : "Import"}
        </Button>
      </div>
    </div>
  );
}
