"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { projectApi } from "@/features/projects/data/projectApi";
import type { Project, ProjectFile } from "@/features/projects/domain/types";
import { ApiError } from "@/shared/api/types";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

const SAVE_DELAY_MS = 1000;
const STDIN_KEY = "__stdin__";

function pickEntry(files: ProjectFile[]): ProjectFile | undefined {
  return files.find((f) => f.is_entrypoint) ?? files[0];
}

/**
 * Local file state for an open project plus debounced saves (one timer per file and one
 * for stdin). Structural actions (add/rename/delete/entrypoint) hit the API immediately.
 */
export function useProjectFiles(project: Project, canEdit: boolean) {
  const [files, setFiles] = useState<ProjectFile[]>(project.files);
  const [activeId, setActiveId] = useState<string | undefined>(pickEntry(project.files)?.id);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [actionError, setActionError] = useState<string | null>(null);

  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const pending = useRef(new Map<string, () => Promise<unknown>>());
  const inFlight = useRef(0);

  const runSave = useCallback(async (key: string) => {
    const task = pending.current.get(key);
    timers.current.delete(key);
    if (!task) return;
    pending.current.delete(key);
    inFlight.current += 1;
    setStatus("saving");
    try {
      await task();
      inFlight.current -= 1;
      if (inFlight.current === 0 && pending.current.size === 0) setStatus("saved");
    } catch {
      inFlight.current -= 1;
      setStatus("error");
    }
  }, []);

  const schedule = useCallback(
    (key: string, task: () => Promise<unknown>) => {
      if (!canEdit) return;
      pending.current.set(key, task);
      const existing = timers.current.get(key);
      if (existing) clearTimeout(existing);
      timers.current.set(
        key,
        setTimeout(() => void runSave(key), SAVE_DELAY_MS),
      );
      setStatus("saving");
    },
    [canEdit, runSave],
  );

  useEffect(() => {
    const timerMap = timers.current;
    const pendingMap = pending.current;
    return () => {
      // Flush unsaved edits when leaving the page.
      timerMap.forEach((timer) => clearTimeout(timer));
      pendingMap.forEach((task) => void task());
    };
  }, []);

  function setContent(fileId: string, content: string) {
    setFiles((current) => current.map((f) => (f.id === fileId ? { ...f, content } : f)));
    schedule(fileId, () => projectApi.updateFile(project.id, fileId, { content }));
  }

  function setStdin(stdin: string) {
    schedule(STDIN_KEY, () => projectApi.update(project.id, { stdin }));
  }

  /** Apply server file metadata while keeping local content for files with unsaved edits. */
  function mergeFromServer(next: Project) {
    setFiles((current) =>
      next.files.map((serverFile) => {
        const local = current.find((f) => f.id === serverFile.id);
        return local && pending.current.has(serverFile.id)
          ? { ...serverFile, content: local.content }
          : serverFile;
      }),
    );
    return next;
  }

  async function act(action: () => Promise<Project>) {
    setActionError(null);
    try {
      return mergeFromServer(await action());
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Action failed");
      return null;
    }
  }

  async function addFile(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const next = await act(() =>
      projectApi.addFile(project.id, { file_name: trimmed, file_path: trimmed }),
    );
    const created = next?.files.find((f) => f.file_path === trimmed);
    if (created) setActiveId(created.id);
  }

  async function renameFile(fileId: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    await act(() =>
      projectApi.updateFile(project.id, fileId, { file_name: trimmed, file_path: trimmed }),
    );
  }

  async function removeFile(fileId: string) {
    const timer = timers.current.get(fileId);
    if (timer) clearTimeout(timer);
    timers.current.delete(fileId);
    pending.current.delete(fileId);
    const next = await act(() => projectApi.removeFile(project.id, fileId));
    if (next && activeId === fileId) setActiveId(pickEntry(next.files)?.id);
  }

  async function setEntrypoint(fileId: string) {
    await act(() => projectApi.updateFile(project.id, fileId, { is_entrypoint: true }));
  }

  const activeFile = files.find((f) => f.id === activeId) ?? pickEntry(files);
  const entryFile = pickEntry(files);

  return {
    files,
    activeFile,
    entryFile,
    setActiveId,
    setContent,
    setStdin,
    addFile,
    renameFile,
    removeFile,
    setEntrypoint,
    status,
    actionError,
  };
}
