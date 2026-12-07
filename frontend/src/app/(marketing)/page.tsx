import Link from "next/link";
import { ArrowRight, Cloud, GitBranch, Play } from "lucide-react";
import { Button } from "@/shared/ui/Button";
import { Logo } from "@/shared/ui/Logo";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";

const features = [
  { icon: Play, title: "Run instantly", text: "Python, Java, C, C++, JavaScript and Go in a sandbox. No signup." },
  { icon: Cloud, title: "Cloud save", text: "Save a buffer as a project and auto-save while you type." },
  { icon: GitBranch, title: "GitHub next", text: "Import repos and commit back from the same workspace." },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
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

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-16 sm:pt-24">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Developer playground
        </p>
        <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-fg sm:text-6xl">
          Write, run and keep your code — <span className="text-accent">in one workspace.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          Not just another online compiler. Run code in the browser, save projects to the cloud,
          and connect GitHub when you are ready.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/compiler">
            <Button className="h-11 px-5">
              Open compiler
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/signup">
            <Button variant="secondary" className="h-11 px-5">
              Create free account
            </Button>
          </Link>
        </div>

        <div className="mt-20 grid gap-3 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-line bg-surface p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-4 font-medium text-fg">{title}</p>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
