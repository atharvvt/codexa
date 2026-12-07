"use client";

import { useState } from "react";
import { authApi } from "@/features/auth/data/authApi";
import { useAuth } from "@/features/auth/application/AuthProvider";
import type { LoginCredentials } from "@/features/auth/domain/types";
import { ApiError } from "@/shared/api/types";

export function useLogin() {
  const { setSession } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function login(credentials: LoginCredentials) {
    setIsPending(true);
    setError(null);
    try {
      const token = await authApi.login(credentials);
      // Token must be stored before /me so the client sends Authorization.
      const { sessionStorage } = await import("@/features/auth/data/sessionStorage");
      sessionStorage.saveToken(token.access_token);
      const user = await authApi.me();
      setSession(token.access_token, user);
      return user;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Login failed";
      setError(message);
      throw err;
    } finally {
      setIsPending(false);
    }
  }

  return { login, error, isPending };
}
