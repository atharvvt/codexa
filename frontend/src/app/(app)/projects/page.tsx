"use client";

import { ProtectedRoute } from "@/features/auth";
import { ProjectList } from "@/features/projects";
import { PageContainer } from "@/shared/ui/PageHeader";

export default function ProjectsPage() {
  return (
    <ProtectedRoute>
      <PageContainer>
        <ProjectList />
      </PageContainer>
    </ProtectedRoute>
  );
}
