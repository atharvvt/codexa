"use client";

import { AuthProvider } from "@/features/auth";
import { ThemeProvider } from "@/shared/theme/ThemeProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}
