import { apiRequest } from "@/shared/api/client";
import { env } from "@/shared/config/env";
import type {
  GitHubBranchResult,
  GitHubChanges,
  GitHubCommitResult,
  GitHubImportInput,
  GitHubRepo,
  GitHubStatus,
} from "@/features/github/domain/types";
import type { Project } from "@/features/projects/domain/types";

export const githubApi = {
  status: () => apiRequest<GitHubStatus>("/api/v1/github/status"),

  /** Top-level navigation so the OAuth state cookie is set on the API origin. */
  connectRedirectUrl: () =>
    `${env.apiBaseUrl}/api/v1/github/connect?redirect=1`,

  loginRedirectUrl: (next?: string) => {
    const params = new URLSearchParams({ redirect: "1" });
    if (next) params.set("next", next);
    return `${env.apiBaseUrl}/api/v1/github/login?${params.toString()}`;
  },

  disconnect: () =>
    apiRequest<void>("/api/v1/github/connection", { method: "DELETE" }),

  listRepos: (page = 1, perPage = 30) =>
    apiRequest<GitHubRepo[]>(
      `/api/v1/github/repos?page=${page}&per_page=${perPage}`,
    ),

  importRepo: (input: GitHubImportInput) =>
    apiRequest<Project>("/api/v1/github/import", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listChanges: (projectId: string) =>
    apiRequest<GitHubChanges>(`/api/v1/github/projects/${projectId}/changes`),

  commit: (projectId: string, payload: { message: string; branch?: string | null }) =>
    apiRequest<GitHubCommitResult>(`/api/v1/github/projects/${projectId}/commit`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  createBranch: (
    projectId: string,
    payload: { name: string; checkout?: boolean },
  ) =>
    apiRequest<GitHubBranchResult>(`/api/v1/github/projects/${projectId}/branch`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  createRepo: (
    projectId: string,
    payload: { name: string; private?: boolean; description?: string | null },
  ) =>
    apiRequest<Project>(`/api/v1/github/projects/${projectId}/create-repo`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
