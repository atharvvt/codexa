"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
  ConnectGitHubButton,
  ImportRepoPanel,
  useGitHubStatus,
} from "@/features/github";
import { useProjectList } from "@/features/projects/application/useProjectList";
import { useUpdateProject } from "@/features/projects/application/useUpdateProject";
import { ProjectCard } from "@/features/projects/ui/ProjectCard";
import { Button } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ErrorState } from "@/shared/ui/ErrorState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Spinner } from "@/shared/ui/Spinner";

export function ProjectList() {
  const { projects, error, isLoading, refresh } = useProjectList();
  const actions = useUpdateProject(() => void refresh());
  const {
    status: githubStatus,
    error: githubError,
    isLoading: githubLoading,
    refresh: refreshGitHub,
    disconnect: disconnectGitHub,
  } = useGitHubStatus();
  const searchParams = useSearchParams();
  const [importOpen, setImportOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    const flag = searchParams.get("github");
    if (flag === "connected") {
      setBanner("GitHub connected.");
      void refreshGitHub();
    } else if (flag === "signed_in") {
      setBanner("Signed in with GitHub.");
      void refreshGitHub();
    } else if (flag === "error") {
      const reason = searchParams.get("reason") || "unknown";
      setBanner(`GitHub connect failed (${reason}).`);
    }
  }, [searchParams, refreshGitHub]);

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Saved workspaces from your CodeSpace account."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {githubStatus.connected ? (
              <>
                <span className="text-xs text-muted">
                  GitHub: <span className="text-fg">{githubStatus.login}</span>
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setImportOpen(true)}
                >
                  Import from GitHub
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void disconnectGitHub().catch(() => undefined)}
                >
                  Disconnect
                </Button>
              </>
            ) : (
              <ConnectGitHubButton
                configured={githubStatus.configured}
                disabled={githubLoading}
              />
            )}
            <Link href="/compiler">
              <Button>
                <Plus className="h-4 w-4" />
                New project
              </Button>
            </Link>
          </div>
        }
      />

      {banner ? (
        <div className="mb-4 rounded-lg border border-line bg-elevated px-3 py-2 text-sm text-fg">
          {banner}
        </div>
      ) : null}

      <ImportRepoPanel
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void refresh()}
      />

      {githubError ? <ErrorState description={githubError} /> : null}
      {isLoading ? <Spinner /> : null}
      {error ? <ErrorState description={error} /> : null}
      {actions.error ? <ErrorState description={actions.error} /> : null}
      {!isLoading && !error && projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Write code in the compiler and click Save, or import a GitHub repository."
        />
      ) : null}
      <ul className="space-y-2">
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            isPending={actions.pendingId === project.id}
            onRename={(name) => void actions.rename(project.id, name)}
            onVisibility={(visibility) => void actions.setVisibility(project.id, visibility)}
            onDelete={() => void actions.remove(project.id)}
          />
        ))}
      </ul>
    </div>
  );
}
