"use client";

import { useAuth } from "@/features/auth/application/AuthProvider";

export function useCurrentUser() {
  const { user, isLoading } = useAuth();
  return { user, isLoading };
}
