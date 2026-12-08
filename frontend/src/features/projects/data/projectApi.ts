import { del, get, patch, post } from "@/shared/api/http";
import type {
  CreateProjectInput,
  Project,
  ProjectSummary,
} from "@/features/projects/domain/types";

export const projectApi = {
  list(): Promise<ProjectSummary[]> {
    return get<ProjectSummary[]>("/api/v1/projects");
  },
  getById(projectId: string): Promise<Project> {
    return get<Project>(`/api/v1/projects/${projectId}`);
  },
  create(payload: CreateProjectInput): Promise<Project> {
    return post<Project>("/api/v1/projects", payload);
  },
  fork(projectId: string): Promise<Project> {
    return post<Project>(`/api/v1/projects/${projectId}/fork`);
  },
  update(
    projectId: string,
    payload: Partial<Pick<Project, "name" | "description" | "visibility" | "stdin">> & {
      language_slug?: string;
    },
  ): Promise<Project> {
    return patch<Project>(`/api/v1/projects/${projectId}`, payload);
  },
  remove(projectId: string): Promise<void> {
    return del<void>(`/api/v1/projects/${projectId}`);
  },
  addFile(
    projectId: string,
    payload: { file_name: string; file_path?: string; content?: string; is_entrypoint?: boolean },
  ): Promise<Project> {
    return post<Project>(`/api/v1/projects/${projectId}/files`, payload);
  },
  updateFile(
    projectId: string,
    fileId: string,
    payload: {
      content?: string;
      file_name?: string;
      file_path?: string;
      is_entrypoint?: boolean;
    },
  ): Promise<Project> {
    return patch<Project>(`/api/v1/projects/${projectId}/files/${fileId}`, payload);
  },
  removeFile(projectId: string, fileId: string): Promise<Project> {
    return del<Project>(`/api/v1/projects/${projectId}/files/${fileId}`);
  },
};
