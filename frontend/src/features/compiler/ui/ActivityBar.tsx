"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Code, FolderOpen, LayoutDashboard } from "lucide-react";
import { cn } from "@/shared/lib/cn";

const items = [
  { href: "/compiler", label: "Compiler", icon: Code },
  { href: "/projects", label: "Projects", icon: FolderOpen },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
];

export function ActivityBar() {
  const pathname = usePathname();
  return (
    <nav className="hidden w-12 shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-2 sm:flex">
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
    </nav>
  );
}
