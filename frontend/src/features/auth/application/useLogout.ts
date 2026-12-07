"use client";

import { useAuth } from "@/features/auth/application/AuthProvider";

export function useLogout() {
  const { clearSession } = useAuth();
  return { logout: clearSession };
}
