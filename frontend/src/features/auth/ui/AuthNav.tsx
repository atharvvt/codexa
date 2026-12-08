"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/features/auth/application/AuthProvider";
import { Button } from "@/shared/ui/Button";

export function AuthNav() {
  const router = useRouter();
  const { user, isLoading, clearSession } = useAuth();

  if (isLoading) return <div className="h-8 w-8" />;

  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <Link href="/login">
          <Button variant="ghost" size="sm">
            Sign in
          </Button>
        </Link>
        <Link href="/signup">
          <Button size="sm">Sign up</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <span
        className="hidden h-7 w-7 items-center sm:flex justify-center rounded-full bg-accent/20 text-xs font-semibold uppercase text-accent"
        title={user.email}
      >
        {user.username.slice(0, 2)}
      </span>
      <span className="hidden px-1 text-sm text-muted md:inline">{user.username}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Sign out"
        title="Sign out"
        onClick={() => {
          void clearSession().finally(() => router.push("/compiler"));
        }}
      >
        <LogOut className="h-4 w-4" />
      </Button>
    </div>
  );
}
