import type { Visibility } from "@/shared/types/common";

export type ProjectFile = {
  id: string;
  project_id: string;
  file_name: string;
  file_path: string;
  content: string;
  is_entrypoint: boolean;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  user_id: string;
  language_id: number | null;
  name: string;
  description: string | null;
  visibility: Visibility;
  stdin: string | null;
  github_owner: string | null;
  github_repo: string | null;
  github_branch: string | null;
  created_at: string;
  updated_at: string;
  files: ProjectFile[];
};

export type ProjectSummary = Omit<Project, "files" | "stdin">;

export type CreateProjectInput = {
  name: string;
  description?: string | null;
  language_slug: string;
  visibility?: Visibility;
  entrypoint_name?: string;
  content?: string;
};
