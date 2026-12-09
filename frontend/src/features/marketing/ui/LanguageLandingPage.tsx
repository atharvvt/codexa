import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  LANGUAGE_LANDINGS,
  MVP_LANG_SLUGS,
  type MvpLangSlug,
} from "@/features/marketing/domain/languageLandings";
import { AdBanner } from "@/shared/ui/AdBanner";
import { Button } from "@/shared/ui/Button";

type Props = {
  slug: MvpLangSlug;
};

export function LanguageLandingPage({ slug }: Props) {
  const landing = LANGUAGE_LANDINGS[slug];
  const others = MVP_LANG_SLUGS.filter((s) => s !== slug);

  return (
    <article className="mx-auto max-w-5xl px-4 pb-16 pt-12 sm:pt-16">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">
        Free online compiler
      </p>
      <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
        {landing.h1}
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{landing.intro}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/compiler?lang=${landing.slug}`}>
          <Button className="h-11 px-5">
            {landing.ctaLabel}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link href="/signup">
          <Button variant="secondary" className="h-11 px-5">
            Create free account
          </Button>
        </Link>
      </div>

      <div className="mt-10">
        <AdBanner slot="language" />
      </div>

      <section className="mt-14">
        <h2 className="text-xl font-semibold text-fg">Frequently asked questions</h2>
        <dl className="mt-6 space-y-5">
          {landing.faq.map((item) => (
            <div key={item.question} className="border-b border-line pb-5 last:border-b-0">
              <dt className="font-medium text-fg">{item.question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold text-fg">Other languages</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {others.map((other) => (
            <li key={other}>
              <Link
                href={`/${other}`}
                className="inline-flex rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-fg transition-colors hover:border-accent/50"
              >
                {LANGUAGE_LANDINGS[other].name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
