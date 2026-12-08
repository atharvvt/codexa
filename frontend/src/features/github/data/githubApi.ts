import { apiRequest } from "@/shared/api/client";
import { env } from "@/shared/config/env";
import type {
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
};
