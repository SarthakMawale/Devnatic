import { Suspense, type ReactNode } from "react";
import { AppShell } from "./app-shell";
import { AccountSettings, NotificationsView } from "./account-settings";
import { redirect } from "next/navigation";
import { authConfigured } from "@/lib/auth";
import { currentSession } from "@/server/session";
import Link from "next/link";
import { LoadingState } from "./loading-state";
import {
  CommunitiesView,
  DashboardView,
  DiscoverView,
  FeedView,
  MarketplaceView,
  MatchesView,
  MessagesView,
  NetworkView,
  ProfileView,
  ProjectsView,
  SavedView,
  VibeView,
} from "./workspace-views";

const views = {
  dashboard: DashboardView,
  discover: DiscoverView,
  matches: MatchesView,
  network: NetworkView,
  messages: MessagesView,
  projects: ProjectsView,
  feed: FeedView,
  communities: CommunitiesView,
  vibe: VibeView,
  marketplace: MarketplaceView,
  profile: ProfileView,
  saved: SavedView,
  settings: AccountSettings,
  notifications: NotificationsView,
} as const;
const titles = {
  dashboard: "Dashboard",
  discover: "Discover",
  matches: "Matches",
  network: "My Network",
  messages: "Messages",
  projects: "Projects",
  feed: "Feed",
  communities: "Communities",
  vibe: "Vibe Zone",
  marketplace: "Marketplace",
  profile: "My profile",
  saved: "Saved profiles",
  settings: "Settings",
  notifications: "Notifications",
} as const;
const descriptions = {
  dashboard: "Your people. Your projects. A little more possibility.",
  discover: "Find the people you’ll be glad you built with.",
  matches: "Thoughtful recommendations, with the reasons behind them.",
  network: "The people who make your next idea possible.",
  messages: "Good collaborations start with a conversation.",
  projects: "Find your next project, or find your next teammate.",
  feed: "What the community is thinking, making, and learning.",
  communities: "Find your corner of the builder universe.",
  vibe: "Every kind of builder. Every path to making.",
  marketplace: "Work and opportunity, built around good people.",
  profile: "A little more of you. A little easier to find.",
  saved: "The people you want to come back to.",
  settings: "Your preferences should belong to you.",
  notifications: "Your next connection could start here.",
} as const;
export function WorkspacePage({ section }: { section: keyof typeof views }) {
  const View = views[section];
  return (
    <AppShell title={titles[section]} description={descriptions[section]} fullScreen={section === "messages"}>
      <Suspense fallback={<LoadingState label="Loading your workspace..." className="loading-state-workspace-main"/>}><SessionGate><View /></SessionGate></Suspense>
    </AppShell>
  );
}
export function WorkspaceContent({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <AppShell title={title} description={description}>
      <Suspense fallback={<LoadingState label="Loading your workspace..." className="loading-state-workspace-main"/>}><SessionGate>{children}</SessionGate></Suspense>
    </AppShell>
  );
}
export async function SessionGate({ children }: { children: ReactNode }) { if (!authConfigured()) return <div className="service-state"><span className="section-kicker">DEVNATIC FOUNDATION</span><h2>Connect the essentials.</h2><p>DEVNATIC uses real accounts and a real database. Set up the services to open your workspace.</p><Link className="button button-white" href="/setup">View setup guide</Link></div>; const session = await currentSession(); if (!session) redirect("/login"); return children; }
