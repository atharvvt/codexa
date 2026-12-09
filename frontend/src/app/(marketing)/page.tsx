import Link from "next/link";
import { ArrowRight, Cloud, GitBranch, Play } from "lucide-react";
import { LANGUAGE_LANDINGS, MVP_LANG_SLUGS } from "@/features/marketing";
import { AdBanner } from "@/shared/ui/AdBanner";
import { Button } from "@/shared/ui/Button";

const features = [
  {
    icon: Play,
    title: "Run instantly",
    text: "Python, Java, C, C++, JavaScript and Go in a sandbox. No signup.",
  },
  {
    icon: Cloud,
    title: "Cloud save",
    text: "Save a buffer as a project and auto-save while you type.",
  },
  {
    icon: GitBranch,
    title: "GitHub workspace",
    text: "Import repos, commit with preview, create branches, and push from the same workspace.",
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-12 pt-16 sm:pt-24">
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

      <div className="mt-12">
        <AdBanner slot="home" />
      </div>

      <div className="mt-16 grid gap-3 sm:grid-cols-3">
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

      <section className="mt-16">
        <h2 className="text-xl font-semibold text-fg">Online compilers by language</h2>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Jump straight into a playground for your language—or read a short landing page first.
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MVP_LANG_SLUGS.map((slug) => {
            const landing = LANGUAGE_LANDINGS[slug];
            return (
              <li key={slug}>
                <Link
                  href={`/${slug}`}
                  className="flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-accent/50"
                >
                  <span className="font-medium text-fg">{landing.name}</span>
                  <span className="mt-1 text-sm text-muted">{landing.h1}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm text-accent">
                    Open page
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
