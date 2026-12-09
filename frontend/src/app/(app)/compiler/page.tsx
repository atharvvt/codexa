import { DEFAULT_SLUG } from "@/features/compiler/domain/defaults";
import { isMvpLangSlug } from "@/features/marketing";
import { PlaygroundCompiler } from "@/features/projects";

type Props = {
  searchParams: Promise<{ lang?: string }>;
};

export default async function CompilerPage({ searchParams }: Props) {
  const { lang } = await searchParams;
  const initialSlug = isMvpLangSlug(lang) ? lang : DEFAULT_SLUG;
  return <PlaygroundCompiler initialSlug={initialSlug} />;
}
