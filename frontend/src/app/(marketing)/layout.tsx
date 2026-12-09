import Link from "next/link";
import { LANGUAGE_LANDINGS, MVP_LANG_SLUGS } from "@/features/marketing";
import { AdBanner } from "@/shared/ui/AdBanner";
import { Button } from "@/shared/ui/Button";
import { Logo } from "@/shared/ui/Logo";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
          <AdBanner slot="home" />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-fg">CodeSpace</p>
              <p className="mt-1 max-w-sm text-sm text-muted">
                Run code in the browser, save to the cloud, and work with GitHub.
              </p>
            </div>
            <nav aria-label="Language compilers">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Online compilers
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {MVP_LANG_SLUGS.map((slug) => (
                  <li key={slug}>
                    <Link
                      href={`/${slug}`}
                      className="text-sm text-fg underline-offset-2 hover:underline"
                    >
                      {LANGUAGE_LANDINGS[slug].name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
