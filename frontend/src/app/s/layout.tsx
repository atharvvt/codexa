import Link from "next/link";
import { AuthNav } from "@/features/auth";
import { Logo } from "@/shared/ui/Logo";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";

export default function SharedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col bg-bg">
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-3">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">
            Shared project
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/compiler" className="hidden px-2 text-sm text-muted hover:text-fg sm:inline">
            Open compiler
          </Link>
          <ThemeToggle />
          <AuthNav />
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
