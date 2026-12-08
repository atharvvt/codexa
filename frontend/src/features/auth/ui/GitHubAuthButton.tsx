"use client";

import { FolderGit2 } from "lucide-react";
import { githubApi } from "@/features/github/data/githubApi";
import { Button } from "@/shared/ui/Button";

type Props = {
  next?: string;
  label?: string;
};

export function GitHubAuthButton({ next, label = "Continue with GitHub" }: Props) {
  return (
    <Button
      type="button"
      variant="secondary"
      className="w-full"
      onClick={() => {
        window.location.href = githubApi.loginRedirectUrl(next);
      }}
    >
      <FolderGit2 className="h-4 w-4" />
      {label}
    </Button>
  );
}
