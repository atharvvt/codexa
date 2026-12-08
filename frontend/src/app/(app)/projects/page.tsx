"use client";

import { Suspense } from "react";
import { ProtectedRoute } from "@/features/auth";
import { ProjectList } from "@/features/projects";
import { PageContainer } from "@/shared/ui/PageHeader";
import { Spinner } from "@/shared/ui/Spinner";

export default function ProjectsPage() {
  return (
    <ProtectedRoute>
      <PageContainer>
        <Suspense fallback={<Spinner />}>
          <ProjectList />
        </Suspense>
      </PageContainer>
    </ProtectedRoute>
  );
}
