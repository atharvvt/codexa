import { SharedProjectView } from "@/features/projects";

export default async function SharedProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <SharedProjectView projectId={projectId} />;
}
