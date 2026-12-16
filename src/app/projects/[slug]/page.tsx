import { WorkspaceContent } from "@/components/workspace-page";
import { ProjectDetail } from "@/components/project-detail";
export default async function Page({ params }: PageProps<"/projects/[slug]">) { const { slug } = await params; return <WorkspaceContent title="Project" description="An idea finds its people."><ProjectDetail slug={slug}/></WorkspaceContent>; }
