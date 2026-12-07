"use client";

import { useEffect, useState } from "react";
import { projectApi } from "@/features/projects/data/projectApi";
import type { Project } from "@/features/projects/domain/types";
import { ApiError } from "@/shared/api/types";

export function useProjectDetail(projectId: string, enabled = true) {
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    projectApi
      .getById(projectId)
      .then((found) => {
        if (!cancelled) setProject(found);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load project");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, enabled]);

  return { project, error, isLoading };
}
