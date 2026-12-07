"use client";

import { useState } from "react";
import { lastProjectStorage } from "@/features/projects/data/lastProjectStorage";
import { projectApi } from "@/features/projects/data/projectApi";
import type { Visibility } from "@/shared/types/common";
import { ApiError } from "@/shared/api/types";

export function useUpdateProject(onChanged: () => void) {
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function runFor(projectId: string, action: () => Promise<unknown>) {
    setPendingId(projectId);
    setError(null);
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Update failed");
    } finally {
      setPendingId(null);
    }
  }

  return {
    error,
    pendingId,
    rename: (projectId: string, name: string) =>
      runFor(projectId, () => projectApi.update(projectId, { name })),
    setVisibility: (projectId: string, visibility: Visibility) =>
      runFor(projectId, () => projectApi.update(projectId, { visibility })),
    remove: (projectId: string) =>
      runFor(projectId, async () => {
        await projectApi.remove(projectId);
        if (lastProjectStorage.get() === projectId) lastProjectStorage.clear();
      }),
  };
}
