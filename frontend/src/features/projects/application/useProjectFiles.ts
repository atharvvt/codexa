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
  const [activeId, setActiveIdState] = useState<string | undefined>(pickEntry(project.files)?.id);
  /** Tabs currently open in the editor bar (subset of files; close does not delete). */
  const [openIds, setOpenIds] = useState<string[]>(() => project.files.map((f) => f.id));
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [actionError, setActionError] = useState<string | null>(null);

  function setActiveId(id: string | undefined) {
    if (id) {
      setOpenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
    setActiveIdState(id);
  }

  function closeTab(id: string) {
    setOpenIds((prev) => {
      if (prev.length <= 1) return prev;
      const index = prev.indexOf(id);
      if (index < 0) return prev;
      const next = prev.filter((x) => x !== id);
      if (activeId === id) {
        const fallback = next[Math.min(index, next.length - 1)] ?? next[0];
        setActiveIdState(fallback);
      }
      return next;
    });
  }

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
    const trimmed = name.trim().replace(/^\/+|\/+$/g, "");
    if (!trimmed) return;
    const parts = trimmed.split("/").filter(Boolean);
    const file_name = parts[parts.length - 1] ?? trimmed;
    const file_path = parts.join("/");
    const next = await act(() =>
      projectApi.addFile(project.id, { file_name, file_path }),
    );
    const created = next?.files.find((f) => f.file_path === file_path);
    if (created) {
      setOpenIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
      setActiveIdState(created.id);
    }
  }

  async function renameFile(fileId: string, name: string) {
    const trimmed = name.trim().replace(/^\/+|\/+$/g, "");
    if (!trimmed) return;
    const current = files.find((f) => f.id === fileId);
    let file_path = trimmed.split("/").filter(Boolean).join("/");
    let file_name = file_path.split("/").pop() ?? trimmed;
    // Basename-only rename keeps the file in its current folder.
    if (!trimmed.includes("/") && current) {
      const parts = current.file_path.split("/").filter(Boolean);
      parts[parts.length - 1] = trimmed;
      file_path = parts.join("/");
      file_name = trimmed;
    }
    await act(() =>
      projectApi.updateFile(project.id, fileId, { file_name, file_path }),
    );
  }

  async function removeFile(fileId: string) {
    const timer = timers.current.get(fileId);
    if (timer) clearTimeout(timer);
    timers.current.delete(fileId);
    pending.current.delete(fileId);
    const next = await act(() => projectApi.removeFile(project.id, fileId));
    if (!next) return;
    setOpenIds((prev) => {
      const remaining = prev.filter((id) => next.files.some((f) => f.id === id));
      if (remaining.length > 0) return remaining;
      const fallback = pickEntry(next.files)?.id;
      return fallback ? [fallback] : [];
    });
    if (activeId === fileId) {
      setActiveIdState(pickEntry(next.files)?.id);
    }
  }

  async function setEntrypoint(fileId: string) {
    await act(() => projectApi.updateFile(project.id, fileId, { is_entrypoint: true }));
  }

  const activeFile = files.find((f) => f.id === activeId) ?? pickEntry(files);
  const entryFile = pickEntry(files);
  const openFiles = openIds
    .map((id) => files.find((f) => f.id === id))
    .filter((f): f is ProjectFile => Boolean(f));

  return {
    files,
    openFiles,
    activeFile,
    entryFile,
    setActiveId,
    closeTab,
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
