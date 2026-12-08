"use client";

import { ProjectCompiler } from "@/features/projects/ui/ProjectCompiler";

/** Public read-only view for `/s/{id}`. Visitors can run the code and copy it to their account. */
export function SharedProjectView({ projectId }: { projectId: string }) {
  return (
    <ProjectCompiler
      projectId={projectId}
      notFoundMessage="This project is private or doesn't exist."
    />
  );
}
