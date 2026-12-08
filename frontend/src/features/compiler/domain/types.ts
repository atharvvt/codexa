export type Language = {
  id: number;
  name: string;
  slug: string;
  version: string | null;
  is_active: boolean;
};

export type RunFile = {
  path: string;
  content: string;
};

export type RunRequest = {
  language_slug: string;
  source: string;
  stdin?: string;
  project_id?: string;
  /** When 2+ files are sent, the backend uses Judge0 multi-file mode (language 89). */
  files?: RunFile[];
  entry_path?: string;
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
