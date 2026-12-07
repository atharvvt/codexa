"use client";

import { useState } from "react";
import { projectApi } from "@/features/projects/data/projectApi";
import type { CreateProjectInput, Project } from "@/features/projects/domain/types";
import { ApiError } from "@/shared/api/types";

export function useCreateProject() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function create(input: CreateProjectInput): Promise<Project> {
    setIsPending(true);
    setError(null);
    try {
      return await projectApi.create(input);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save project");
      throw err;
    } finally {
      setIsPending(false);
    }
  }

  return { create, error, isPending };
}
