import { AuthNav } from "@/features/auth";
import { Logo } from "@/shared/ui/Logo";
import { NavTabs } from "@/shared/ui/NavTabs";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";

const links = [
  { href: "/compiler", label: "Compiler" },
  { href: "/projects", label: "Projects" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col bg-bg">
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-3">
        <Logo />
        <NavTabs links={links} />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <AuthNav />
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
