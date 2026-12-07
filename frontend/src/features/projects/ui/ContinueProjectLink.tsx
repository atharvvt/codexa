"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { useCurrentUser } from "@/features/auth";
import { lastProjectStorage } from "@/features/projects/data/lastProjectStorage";
import { projectApi } from "@/features/projects/data/projectApi";
import type { Project } from "@/features/projects/domain/types";

export function ContinueProjectLink() {
  const { user } = useCurrentUser();
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    if (!user) {
      setProject(null);
      return;
    }
    const lastId = lastProjectStorage.get();
    if (!lastId) return;
    projectApi
      .getById(lastId)
      .then((found) => {
        if (found.user_id === user.id) setProject(found);
      })
      .catch(() => lastProjectStorage.clear());
  }, [user]);

  if (!project) return null;

  return (
    <Link
      href={`/compiler/${project.id}`}
      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted hover:bg-elevated hover:text-fg"
    >
      <History className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">
        Continue <span className="text-fg">{project.name}</span>
      </span>
    </Link>
  );
}
