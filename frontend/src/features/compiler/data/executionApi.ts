import { post } from "@/shared/api/http";
import type { RunRequest, RunResult } from "@/features/compiler/domain/types";

export const executionApi = {
  run(payload: RunRequest): Promise<RunResult> {
    return post<RunResult>("/api/v1/execute", payload);
  },
};
