"use client";

import { CompilerWorkspace } from "@/features/compiler";
import { ContinueProjectLink } from "@/features/projects/ui/ContinueProjectLink";
import { SaveProjectButton } from "@/features/projects/ui/SaveProjectButton";

type Props = {
  initialSlug?: string;
};

/** Anonymous-friendly scratch compiler with Save-as-project for signed-in users. */
export function PlaygroundCompiler({ initialSlug }: Props) {
  return (
    <CompilerWorkspace
      initialSlug={initialSlug}
      rootName="scratch"
      explorerFooter={<ContinueProjectLink />}
      toolbarExtra={({ slug, source }) => <SaveProjectButton slug={slug} source={source} />}
    />
  );
}
