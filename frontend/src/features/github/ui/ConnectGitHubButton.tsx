"use client";

import { FolderGit2 } from "lucide-react";
import { githubApi } from "@/features/github/data/githubApi";
import { Button } from "@/shared/ui/Button";

type Props = {
  configured?: boolean;
  disabled?: boolean;
};

export function ConnectGitHubButton({ configured = true, disabled }: Props) {
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={disabled || !configured}
      title={
        configured
          ? "Connect your GitHub account"
          : "GitHub OAuth is not configured on the server"
      }
      onClick={() => {
        window.location.href = githubApi.connectRedirectUrl();
      }}
    >
      <FolderGit2 className="h-4 w-4" />
      Connect GitHub
    </Button>
  );
}
