"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/features/auth";
import { CompilerWorkspace, useLanguages, type WorkspaceStatus } from "@/features/compiler";
import { useProjectDetail } from "@/features/projects/application/useProjectDetail";
import { useProjectFiles, type SaveStatus } from "@/features/projects/application/useProjectFiles";
import { lastProjectStorage } from "@/features/projects/data/lastProjectStorage";
import type { Project } from "@/features/projects/domain/types";
import { CreateRepoButton, GitHubCommitPanel } from "@/features/github";
import { ForkButton } from "@/features/projects/ui/ForkButton";
import { DownloadZipButton } from "@/features/projects/ui/DownloadZipButton";
import { tabLabel } from "@/features/projects/domain/fileTree";
import { ProjectExplorer } from "@/features/projects/ui/ProjectExplorer";
import { ShareButton } from "@/features/projects/ui/ShareButton";
import { ErrorState } from "@/shared/ui/ErrorState";
import { PageContainer } from "@/shared/ui/PageHeader";
import { Spinner } from "@/shared/ui/Spinner";

type Props = {
  projectId: string;
  notFoundMessage?: string;
};

export function ProjectCompiler({ projectId, notFoundMessage }: Props) {
  const { user, isLoading: isUserLoading } = useCurrentUser();
  const { project, error, isLoading } = useProjectDetail(projectId, !isUserLoading);
  const { languages, isLoading: isLanguagesLoading } = useLanguages();

  if (isUserLoading || isLoading || isLanguagesLoading) {
    return (
      <div className="flex h-full min-h-[50vh] items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <PageContainer>
        <div className="space-y-3">
          <ErrorState
            title="Project unavailable"
            description={notFoundMessage ?? error ?? "Project not found"}
          />
          <Link href="/compiler" className="text-sm text-muted underline hover:text-fg">
            Open the compiler
          </Link>
        </div>
      </PageContainer>
    );
  }

  if (project.files.length === 0) {
    return (
      <PageContainer>
        <ErrorState title="Project has no files" />
      </PageContainer>
    );
  }

  const slug = languages.find((l) => l.id === project.language_id)?.slug ?? "python";
  const isOwner = user?.id === project.user_id;

  return <ProjectEditor key={project.id} project={project} slug={slug} isOwner={isOwner} />;
}

const SAVE_STATUS: Record<SaveStatus, WorkspaceStatus> = {
  idle: { label: "All changes saved", tone: "muted" },
  saving: { label: "Saving…", tone: "muted", pending: true },
  saved: { label: "Saved", tone: "success" },
  error: { label: "Save failed — retrying on next edit", tone: "danger" },
};

function ProjectEditor({
  project,
  slug,
  isOwner,
}: {
  project: Project;
  slug: string;
  isOwner: boolean;
}) {
  const workspace = useProjectFiles(project, isOwner);
  const [visibility, setVisibility] = useState(project.visibility);
  const [githubBranch, setGithubBranch] = useState(project.github_branch);
  const [githubOwner, setGithubOwner] = useState(project.github_owner);
  const [githubRepo, setGithubRepo] = useState(project.github_repo);
  const { activeFile, entryFile } = workspace;
  const isLinked = Boolean(githubOwner && githubRepo && githubBranch);

  useEffect(() => {
    if (isOwner) lastProjectStorage.set(project.id);
  }, [isOwner, project.id]);

  if (!activeFile || !entryFile) return null;

  return (
    <CompilerWorkspace
      initialSlug={slug}
      value={activeFile.content}
      editorKey={`${project.id}/${activeFile.id}/${activeFile.file_path}`}
      runSource={entryFile.content}
      runFiles={workspace.files.map((f) => ({
        path: f.file_path,
        content: f.content,
      }))}
      entryPath={entryFile.file_path}
      onSourceChange={(content) => workspace.setContent(activeFile.id, content)}
      initialStdin={project.stdin ?? ""}
      onStdinChange={isOwner ? workspace.setStdin : undefined}
      lockLanguage
      readOnly={!isOwner}
      projectId={project.id}
      rootName={project.name}
      fileName={activeFile.file_path}
      tabs={workspace.openFiles.map((f) => ({
        id: f.id,
        label: tabLabel(f, workspace.files),
        isEntry: f.is_entrypoint,
      }))}
      activeTabId={activeFile.id}
      onSelectTab={workspace.setActiveId}
      onCloseTab={workspace.closeTab}
      onAddTab={isOwner ? (name) => void workspace.addFile(name) : undefined}
      explorer={
        <ProjectExplorer
          projectName={project.name}
          files={workspace.files}
          activeId={activeFile.id}
          canEdit={isOwner}
          error={workspace.actionError}
          onSelect={workspace.setActiveId}
          onAdd={(name) => void workspace.addFile(name)}
          onRename={(id, name) => void workspace.renameFile(id, name)}
          onDelete={(id) => void workspace.removeFile(id)}
          onSetEntrypoint={(id) => void workspace.setEntrypoint(id)}
        />
      }
      toolbarExtra={() =>
        isOwner ? (
          <div className="flex items-center gap-1.5">
            <DownloadZipButton projectId={project.id} />
            {isLinked ? (
              <GitHubCommitPanel
                projectId={project.id}
                owner={githubOwner!}
                repo={githubRepo!}
                branch={githubBranch!}
                onBranchChange={setGithubBranch}
              />
            ) : (
              <CreateRepoButton
                projectId={project.id}
                defaultName={project.name}
                onCreated={(next) => {
                  setGithubOwner(next.github_owner);
                  setGithubRepo(next.github_repo);
                  setGithubBranch(next.github_branch);
                }}
              />
            )}
            <ShareButton
              projectId={project.id}
              visibility={visibility}
              onVisibilityChange={setVisibility}
            />
          </div>
        ) : (
          <ForkButton projectId={project.id} />
        )
      }
      status={
        isOwner
          ? SAVE_STATUS[workspace.status]
          : { label: `Read-only · ${visibility}`, tone: "muted" }
      }
    />
  );
}
