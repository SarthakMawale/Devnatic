import { WorkspaceContent } from "@/components/workspace-page";
import { ProfileView } from "@/components/workspace-views";
export default async function Page({ params }: PageProps<"/u/[username]">) { const { username } = await params; return <WorkspaceContent title="Developer profile" description="Meet the person behind the toolkit."><ProfileView username={username}/></WorkspaceContent>; }
