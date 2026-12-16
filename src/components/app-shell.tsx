"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  ChevronDown,
  Compass,
  Grid2X2,
  Hash,
  Home,
  Layers3,
  Menu,
  MessageCircle,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar, Logo } from "./brand";
import { useAccount } from "@/lib/use-account";
import { useApi } from "@/lib/api-client";
import { WorkspaceSearch } from "./workspace-search";

const mainLinks = [
  ["Dashboard", "/dashboard", Home],
  ["Discover", "/discover", Compass],
  ["Matches", "/matches", Sparkles],
  ["My Network", "/network", Users],
  ["Messages", "/messages", MessageCircle],
  ["Projects", "/projects", BriefcaseBusiness],
  ["Feed", "/feed", Hash],
  ["Communities", "/communities", Layers3],
  ["Vibe Zone", "/vibe", Zap],
  ["Marketplace", "/marketplace", Grid2X2],
] as const;

function useUnreadMessageCount() {
  const { data, refresh } = useApi<{ unreadMessages: number }>("/api/messages/unread", { keepPreviousData: true });
  useEffect(() => {
    const update = () => { if (document.visibilityState === "visible") refresh(); };
    const interval = window.setInterval(update, 5000);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", update); };
  }, [refresh]);
  return data?.unreadMessages || 0;
}

function UnreadMessageBadge({ count }: { count: number }) {
  return count > 0 ? <span className="message-unread-badge" aria-label={`${count} unread message${count === 1 ? "" : "s"}`}>{count > 99 ? "99+" : count}</span> : null;
}

function Sidebar({ open, close, unreadMessages }: { open: boolean; close: () => void; unreadMessages: number }) {
  const pathname = usePathname();
  const account = useAccount();
  return (
    <>
      {open && (
        <button
          className="sidebar-dismiss"
          onClick={close}
          aria-label="Close navigation"
        />
      )}
      <aside className={`workspace-sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <Logo small />
          <button
            className="icon-button sidebar-close"
            onClick={close}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>
        <div className="sidebar-menu">
          <div className="workspace-nav-label">Workspace</div>
          <nav className="workspace-nav" aria-label="Workspace navigation">
            {mainLinks.map(([label, href, Icon]) => (
              <Link
                key={label}
                href={href}
                onClick={close}
                className={
                  pathname === href ||
                  (href !== "/dashboard" && pathname.startsWith(`${href}/`))
                    ? "active"
                    : ""
                }
              >
                <Icon size={16} />
                {label}
                {label === "Messages" && <UnreadMessageBadge count={unreadMessages}/>}
              </Link>
            ))}
          </nav>
          <div className="workspace-nav-label">Your space</div>
          <nav className="workspace-nav" aria-label="Your space">
            <Link
              href="/profile"
              onClick={close}
              className={pathname === "/profile" ? "active" : ""}
            >
              <Users size={16} />
              My profile
            </Link>
            <Link
              href="/saved"
              onClick={close}
              className={pathname === "/saved" ? "active" : ""}
            >
              <Bookmark size={16} />
              Saved profiles
            </Link>
            <Link
              href="/settings"
              onClick={close}
              className={pathname === "/settings" ? "active" : ""}
            >
              <Settings size={16} />
              Settings
            </Link>
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-project"><div className="sidebar-project-heading"><span>Your projects</span><Link href="/projects/new" aria-label="Create project"><Plus size={13}/></Link></div><Link href="/projects">Open your project hub <ArrowRight size={12}/></Link></div>
          <Link href="/profile" className="sidebar-account" onClick={close}>
            <span className="initials-avatar small">{account?.user.name.slice(0, 1).toUpperCase() || "D"}</span>
            <div>
              <strong>{account?.user.name || "Your account"}</strong>
              <span>{account?.profile?.username ? `@${account.profile.username}` : "Complete your profile"}</span>
            </div>
            <ChevronDown size={13} />
          </Link>
        </div>
      </aside>
    </>
  );
}

export function AppShell({
  children,
  title = "Dashboard",
  description,
  fullScreen = false,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  fullScreen?: boolean;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const account = useAccount();
  const unreadMessages = useUnreadMessageCount();
  return (
    <div className={`workspace ${sidebarOpen ? "workspace-menu-open" : ""}`}>
      <div className="workspace-layout">
         <Sidebar open={sidebarOpen} close={() => setSidebarOpen(false)} unreadMessages={unreadMessages}/>
        <div className={`workspace-main ${fullScreen ? "workspace-main-chat" : ""}`}>
          <header className="workspace-topbar">
            <div className="workspace-breadcrumb">
              <button
                className="icon-button workspace-menu"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
              >
                <Menu size={17} />
              </button>
              <span>Workspace</span>
              <span>/</span>
              <strong>{title}</strong>
            </div>
            <div className="workspace-top-actions">
              <WorkspaceSearch userId={account?.user.id}/>
              <Link
                href="/notifications"
                className="icon-button"
                aria-label="Notifications"
              >
                <Bell size={15} />
              </Link>
              <Link href="/profile">
                <Avatar name={account?.user.name} src={account?.user.image || undefined} size={27} className="top-avatar" />
              </Link>
            </div>
          </header>
          <main id="main-content" className={`workspace-content ${fullScreen ? "workspace-content-chat" : ""}`}>
            <div className="workspace-page-heading">
              <div>
                <div className="section-kicker">
                  {title === "Dashboard"
                    ? "YOUR BUILDING SPACE"
                    : `DEVNATIC / ${title.toUpperCase()}`}
                </div>
                <h1>{title}</h1>
                {description && <p>{description}</p>}
              </div>
              {title === "Projects" && (
                <Link
                  href="/projects/new"
                  className="button button-white button-small"
                >
                  <Plus size={14} /> New project
                </Link>
              )}
            </div>
            {children}
          </main>
        </div>
      </div>
      <nav className="mobile-bottom-nav">
        <Link
          href="/dashboard"
          className={title === "Dashboard" ? "active" : ""}
        >
          <Home size={17} />
          Home
        </Link>
        <Link href="/discover" className={title === "Discover" ? "active" : ""}>
          <Compass size={17} />
          Discover
        </Link>
        <Link
          href="/matches"
          className={title === "Matches" ? "active" : ""}
        >
          <Sparkles size={17} />
          Matches
        </Link>
        <Link href="/messages" className={title === "Messages" ? "active" : ""}>
          <MessageCircle size={17} />
          Chat
          <UnreadMessageBadge count={unreadMessages}/>
        </Link>
        <Link
          href="/profile"
          className={title === "My profile" ? "active" : ""}
        >
          <Users size={17} />
          Profile
        </Link>
      </nav>
    </div>
  );
}
