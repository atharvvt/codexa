"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Code, FolderOpen, LayoutDashboard, LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/features/auth";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { cn } from "@/shared/lib/cn";

const items = [
  { href: "/compiler", label: "Compiler", icon: Code },
  { href: "/projects", label: "Projects", icon: FolderOpen },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
];

export function ActivityBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, clearSession } = useAuth();

  return (
    <nav className="flex w-12 shrink-0 flex-col items-center border-r border-line bg-surface py-2">
      <div className="flex flex-1 flex-col items-center gap-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-label={label}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
                active ? "bg-accent/15 text-accent" : "text-muted hover:bg-elevated hover:text-fg",
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-1 border-t border-line pt-2">
        <ThemeToggle />
        {isLoading ? (
          <div className="h-9 w-9" />
        ) : user ? (
          <>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold uppercase text-accent"
              title={user.email}
              aria-label={user.username}
            >
              {user.username.slice(0, 2)}
            </span>
            <button
              type="button"
              title="Sign out"
              aria-label="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-fg"
              onClick={() => {
                void clearSession().finally(() => router.push("/compiler"));
              }}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </>
        ) : (
          <Link
            href="/login"
            title="Sign in"
            aria-label="Sign in"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-fg"
          >
            <LogIn className="h-4 w-4" />
          </Link>
        )}
      </div>
    </nav>
  );
}
