"use client";

import { useEffect, useRef, useState } from "react";
import { projectApi } from "@/features/projects/data/projectApi";
import { useDebounce } from "@/shared/hooks/useDebounce";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type Options = {
  projectId: string;
  fileId: string;
  initialContent: string;
  enabled: boolean;
};

export function useAutoSave({ projectId, fileId, initialContent, enabled }: Options) {
  const [content, setContent] = useState(initialContent);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const lastSaved = useRef(initialContent);
  const debounced = useDebounce(content, 1000);

  useEffect(() => {
    if (!enabled || debounced === lastSaved.current) return;
    let cancelled = false;
    setStatus("saving");
    projectApi
      .updateFile(projectId, fileId, { content: debounced })
      .then(() => {
        if (cancelled) return;
        lastSaved.current = debounced;
        setStatus("saved");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, enabled, projectId, fileId]);

  return { content, setContent, status };
}
