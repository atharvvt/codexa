"use client";

import { useCallback, useEffect, useState } from "react";
import { githubApi } from "@/features/github/data/githubApi";
import type { GitHubStatus } from "@/features/github/domain/types";
import { ApiError } from "@/shared/api/types";

const EMPTY: GitHubStatus = {
  connected: false,
  login: null,
  avatar_url: null,
  configured: true,
};

export function useGitHubStatus() {
  const [status, setStatus] = useState<GitHubStatus>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setStatus(await githubApi.status());
    } catch (err) {
      setStatus(EMPTY);
      setError(err instanceof ApiError ? err.message : "Could not load GitHub status");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const disconnect = useCallback(async () => {
    setError(null);
    try {
      await githubApi.disconnect();
      setStatus((prev) => ({
        ...prev,
        connected: false,
        login: null,
        avatar_url: null,
      }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not disconnect GitHub");
      throw err;
    }
  }, []);

  return { status, error, isLoading, refresh, disconnect };
}
