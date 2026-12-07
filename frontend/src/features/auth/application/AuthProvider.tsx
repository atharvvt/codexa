"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { setAccessTokenGetter } from "@/shared/api/client";
import { authApi } from "@/features/auth/data/authApi";
import { sessionStorage } from "@/features/auth/data/sessionStorage";
import type { User } from "@/features/auth/domain/types";

type AuthContextValue = {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  setSession: (token: string, user: User) => void;
  clearSession: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setAccessTokenGetter(() => sessionStorage.getToken());
    const existing = sessionStorage.getToken();
    if (!existing) {
      setIsLoading(false);
      return;
    }
    setToken(existing);
    authApi
      .me()
      .then(setUser)
      .catch(() => {
        sessionStorage.clearToken();
        setToken(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const setSession = useCallback((nextToken: string, nextUser: User) => {
    sessionStorage.saveToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    sessionStorage.clearToken();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const next = await authApi.me();
    setUser(next);
  }, []);

  const value = useMemo(
    () => ({ user, token, isLoading, setSession, clearSession, refreshUser }),
    [user, token, isLoading, setSession, clearSession, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
