import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getLanguageLanding,
  LanguageLandingPage,
  MVP_LANG_SLUGS,
  type MvpLangSlug,
} from "@/features/marketing";

type Props = {
  params: Promise<{ lang: string }>;
};

export function generateStaticParams() {
  return MVP_LANG_SLUGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const landing = getLanguageLanding(lang);
  if (!landing) return { title: "Not found" };
  return {
    title: landing.title,
    description: landing.description,
    alternates: { canonical: `/${landing.slug}` },
    openGraph: {
      title: landing.title,
      description: landing.description,
      type: "website",
    },
  };
}

export default async function LanguageSeoPage({ params }: Props) {
  const { lang } = await params;
  const landing = getLanguageLanding(lang);
  if (!landing) notFound();
  return <LanguageLandingPage slug={landing.slug as MvpLangSlug} />;
}
