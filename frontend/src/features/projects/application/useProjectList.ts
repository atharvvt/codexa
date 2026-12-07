"use client";

import { useCallback, useEffect, useState } from "react";
import { projectApi } from "@/features/projects/data/projectApi";
import type { ProjectSummary } from "@/features/projects/domain/types";
import { ApiError } from "@/shared/api/types";

export function useProjectList() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setProjects(await projectApi.list());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load projects");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { projects, error, isLoading, refresh };
}
