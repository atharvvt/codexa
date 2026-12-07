const TOKEN_KEY = "codespace.access_token";

export const sessionStorage = {
  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  saveToken(token: string): void {
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clearToken(): void {
    window.localStorage.removeItem(TOKEN_KEY);
  },
};
