"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/features/auth";
import { CompilerWorkspace, useLanguages, type WorkspaceStatus } from "@/features/compiler";
import { useAutoSave, type SaveStatus } from "@/features/projects/application/useAutoSave";
import { useProjectDetail } from "@/features/projects/application/useProjectDetail";
import { lastProjectStorage } from "@/features/projects/data/lastProjectStorage";
import type { Project, ProjectFile } from "@/features/projects/domain/types";
import { ErrorState } from "@/shared/ui/ErrorState";
import { PageContainer } from "@/shared/ui/PageHeader";
import { Spinner } from "@/shared/ui/Spinner";

export function ProjectCompiler({ projectId }: { projectId: string }) {
  const { user, isLoading: isUserLoading } = useCurrentUser();
  const { project, error, isLoading } = useProjectDetail(projectId, !isUserLoading);
  const { languages, isLoading: isLanguagesLoading } = useLanguages();

  if (isUserLoading || isLoading || isLanguagesLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <PageContainer>
        <div className="space-y-3">
          <ErrorState title="Project unavailable" description={error ?? "Project not found"} />
          <Link href="/projects" className="text-sm text-muted underline hover:text-fg">
            Back to projects
          </Link>
        </div>
      </PageContainer>
    );
  }

  const file = project.files.find((f) => f.is_entrypoint) ?? project.files[0];
  if (!file) {
    return (
      <PageContainer>
        <ErrorState title="Project has no files" />
      </PageContainer>
    );
  }

  const slug = languages.find((l) => l.id === project.language_id)?.slug ?? "python";
  const isOwner = user?.id === project.user_id;

  return (
    <ProjectEditor key={file.id} project={project} file={file} slug={slug} isOwner={isOwner} />
  );
}

const SAVE_STATUS: Record<SaveStatus, WorkspaceStatus> = {
  idle: { label: "All changes saved", tone: "muted" },
  saving: { label: "Saving…", tone: "muted", pending: true },
  saved: { label: "Saved", tone: "success" },
  error: { label: "Save failed — retrying on next edit", tone: "danger" },
};

function ProjectEditor({
  project,
  file,
  slug,
  isOwner,
}: {
  project: Project;
  file: ProjectFile;
  slug: string;
  isOwner: boolean;
}) {
  const { setContent, status } = useAutoSave({
    projectId: project.id,
    fileId: file.id,
    initialContent: file.content,
    enabled: isOwner,
  });

  useEffect(() => {
    if (isOwner) lastProjectStorage.set(project.id);
  }, [isOwner, project.id]);

  return (
    <CompilerWorkspace
      initialSlug={slug}
      initialSource={file.content}
      lockLanguage
      readOnly={!isOwner}
      onSourceChange={setContent}
      projectId={project.id}
      rootName={project.name}
      fileName={file.file_name}
      status={
        isOwner
          ? SAVE_STATUS[status]
          : { label: `Read-only · ${project.visibility}`, tone: "muted" }
      }
    />
  );
}
