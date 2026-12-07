const KEY = "codespace.last_project_id";

export const lastProjectStorage = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(KEY);
  },
  set(projectId: string): void {
    window.localStorage.setItem(KEY, projectId);
  },
  clear(): void {
    window.localStorage.removeItem(KEY);
  },
};
