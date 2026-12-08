export type GitHubStatus = {
  connected: boolean;
  login: string | null;
  avatar_url: string | null;
  configured: boolean;
};

export type GitHubRepo = {
  full_name: string;
  owner: string;
  name: string;
  private: boolean;
  default_branch: string;
  description: string | null;
};

export type GitHubImportInput = {
  owner: string;
  repo: string;
  branch?: string | null;
  path?: string | null;
};
