import { ProjectCompiler } from "@/features/projects";

type Props = {
  params: Promise<{ projectId: string }>;
};

export default async function ProjectCompilerPage({ params }: Props) {
  const { projectId } = await params;
  return <ProjectCompiler projectId={projectId} />;
}
