"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { projectApi } from "@/features/projects/data/projectApi";
import type { Visibility } from "@/shared/types/common";
import { Button } from "@/shared/ui/Button";

type Props = {
  projectId: string;
  visibility: Visibility;
  onVisibilityChange: (visibility: Visibility) => void;
};

export function ShareButton({ projectId, visibility, onVisibilityChange }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  async function share() {
    if (visibility === "private") {
      const ok = window.confirm(
        "Sharing makes this project public: anyone with the link can view and run it. Continue?",
      );
      if (!ok) return;
      try {
        await projectApi.update(projectId, { visibility: "public" });
        onVisibilityChange("public");
      } catch {
        setState("error");
        return;
      }
    }
    const url = `${window.location.origin}/s/${projectId}`;
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      window.prompt("Copy this link", url);
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <Button variant="secondary" size="sm" onClick={() => void share()}>
      {state === "copied" ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
      <span className="hidden sm:inline">
        {state === "copied" ? "Link copied" : state === "error" ? "Share failed" : "Share"}
      </span>
    </Button>
  );
}
