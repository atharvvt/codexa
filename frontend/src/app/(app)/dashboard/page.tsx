"use client";

import { ProtectedRoute } from "@/features/auth";
import { DashboardHome } from "@/features/dashboard";
import { PageContainer } from "@/shared/ui/PageHeader";

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <PageContainer>
        <DashboardHome />
      </PageContainer>
    </ProtectedRoute>
  );
}
