"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib/cn";

type NavLink = { href: string; label: string };

export function NavTabs({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex min-w-0 items-center rounded-lg border border-line bg-surface p-0.5">
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "rounded-md px-2 py-1 text-xs transition-colors sm:px-3 sm:text-sm",
              active ? "bg-elevated text-fg shadow-sm" : "text-muted hover:text-fg",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
