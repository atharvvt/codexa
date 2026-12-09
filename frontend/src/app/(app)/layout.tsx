import { ActivityBar } from "@/features/compiler";
import { AdBanner } from "@/shared/ui/AdBanner";
import { Logo } from "@/shared/ui/Logo";

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col bg-bg">
      <header className="flex h-12 shrink-0 items-center border-b border-line bg-surface px-3">
        <Logo />
      </header>
      <div className="shrink-0 border-b border-line px-3 py-2">
        <AdBanner slot="app" className="min-h-[72px] rounded-md" />
      </div>
      <div className="flex min-h-0 flex-1">
        <ActivityBar />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
