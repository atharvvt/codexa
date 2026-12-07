"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Save, X } from "lucide-react";
import { useCurrentUser } from "@/features/auth";
import { ENTRY_FILE_NAMES } from "@/features/compiler";
import { useCreateProject } from "@/features/projects/application/useCreateProject";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";

type Props = {
  slug: string;
  source: string;
};

export function SaveProjectButton({ slug, source }: Props) {
  const router = useRouter();
  const { user, isLoading } = useCurrentUser();
  const { create, error, isPending } = useCreateProject();
  const [isNaming, setIsNaming] = useState(false);
  const [name, setName] = useState("");

  if (isLoading) return null;

  if (!user) {
    return (
      <Link href="/login" title="Sign in to save this code as a project">
        <Button variant="secondary" size="sm">
          <Save className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign in to save</span>
        </Button>
      </Link>
    );
  }

  if (!isNaming) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setIsNaming(true)}>
        <Save className="h-3.5 w-3.5" />
        Save
      </Button>
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      const project = await create({
        name: name.trim(),
        language_slug: slug,
        entrypoint_name: ENTRY_FILE_NAMES[slug] ?? "main.txt",
        content: source,
      });
      router.push(`/compiler/${project.id}`);
    } catch {
      // error shown next to the form
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex items-center gap-1">
      <Input
        autoFocus
        className="h-7 w-36 text-xs"
        placeholder="Project name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        maxLength={150}
        title={error ?? undefined}
        aria-invalid={Boolean(error)}
      />
      <Button type="submit" variant="secondary" size="sm" disabled={isPending || !name.trim()}>
        {isPending ? "Saving…" : "Save"}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        aria-label="Cancel"
        onClick={() => setIsNaming(false)}
      >
        <X className="h-3.5 w-3.5" />
      </Button>
      {error ? (
        <span className="max-w-40 truncate text-xs text-danger" title={error}>
          {error}
        </span>
      ) : null}
    </form>
  );
}
