import { ActivityBar } from "@/features/compiler";
import { Logo } from "@/shared/ui/Logo";

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col bg-bg">
      <header className="flex h-12 shrink-0 items-center border-b border-line bg-surface px-3">
        <Logo />
      </header>
      <div className="flex min-h-0 flex-1">
        <ActivityBar />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
