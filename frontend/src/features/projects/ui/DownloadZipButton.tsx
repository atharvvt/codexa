"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { env } from "@/shared/config/env";
import { Button } from "@/shared/ui/Button";

type Props = {
  projectId: string;
};

export function DownloadZipButton({ projectId }: Props) {
  const [pending, setPending] = useState(false);

  async function download() {
    setPending(true);
    try {
      const response = await fetch(`${env.apiBaseUrl}/api/v1/projects/${projectId}/zip`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`Download failed (${response.status})`);
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const filename = match?.[1] || "project.zip";
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      window.alert("Could not download ZIP.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      title="Download ZIP"
      aria-label="Download ZIP"
      disabled={pending}
      onClick={() => void download()}
    >
      <Download className="h-3.5 w-3.5" />
      <span className="hidden xl:inline">{pending ? "…" : "ZIP"}</span>
    </Button>
  );
}
