"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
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

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Saved workspaces from your CodeSpace account."
        actions={
          <Link href="/compiler">
            <Button>
              <Plus className="h-4 w-4" />
              New project
            </Button>
          </Link>
        }
      />
      {isLoading ? <Spinner /> : null}
      {error ? <ErrorState description={error} /> : null}
      {actions.error ? <ErrorState description={actions.error} /> : null}
      {!isLoading && !error && projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Write code in the compiler and click Save."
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
