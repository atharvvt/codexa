"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import { useCurrentUser } from "@/features/auth";
import { projectApi } from "@/features/projects/data/projectApi";
import { Button } from "@/shared/ui/Button";

export function ForkButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const [isPending, setIsPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function fork() {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/s/${projectId}`)}`);
      return;
    }
    setIsPending(true);
    setFailed(false);
    try {
      const copy = await projectApi.fork(projectId);
      router.push(`/compiler/${copy.id}`);
    } catch {
      setFailed(true);
      setIsPending(false);
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => void fork()}
      disabled={isPending}
      title="Copy to my projects"
      aria-label="Copy to my projects"
    >
      <Copy className="h-3.5 w-3.5" />
      <span className="hidden xl:inline">
        {failed ? "Copy failed" : isPending ? "Copying…" : "Copy to my projects"}
      </span>
    </Button>
  );
}
