"use client";

import { useState } from "react";
import { executionApi } from "@/features/compiler/data/executionApi";
import type { RunRequest, RunResult } from "@/features/compiler/domain/types";
import { ApiError } from "@/shared/api/types";

export function useRunCode() {
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  async function run(payload: RunRequest) {
    setIsRunning(true);
    setError(null);
    setResult(null);
    try {
      const next = await executionApi.run(payload);
      setResult(next);
      return next;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Run failed";
      setError(message);
      throw err;
    } finally {
      setIsRunning(false);
    }
  }

  return { run, result, error, isRunning };
}
