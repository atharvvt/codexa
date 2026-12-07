export type Language = {
  id: number;
  name: string;
  slug: string;
  version: string | null;
  is_active: boolean;
};

export type RunRequest = {
  language_slug: string;
  source: string;
  stdin?: string;
  project_id?: string;
};

export type RunResult = {
  id: string;
  status: string;
  stdout: string | null;
  stderr: string | null;
  execution_time: number | null;
  memory_kb: number | null;
  language_id: number;
  language_slug: string;
  created_at: string;
};
