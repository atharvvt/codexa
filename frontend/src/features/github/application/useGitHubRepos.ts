"use client";

import { useCallback, useEffect, useState } from "react";
import { githubApi } from "@/features/github/data/githubApi";
import type { GitHubRepo } from "@/features/github/domain/types";
import { ApiError } from "@/shared/api/types";

export function useGitHubRepos(enabled: boolean) {
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setRepos([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      setRepos(await githubApi.listRepos());
    } catch (err) {
      setRepos([]);
      setError(err instanceof ApiError ? err.message : "Could not load repositories");
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { repos, error, isLoading, refresh };
}
