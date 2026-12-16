"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ChevronDown, LayoutDashboard, LogOut, Menu, UserRound, X } from "lucide-react";
import { Logo, Avatar } from "./brand";


type NavUser = { id: string; name: string; email: string; image?: string | null };

export function PublicNavClient({ initialUser }: { initialUser: NavUser | null }) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const router = useRouter();

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST", credentials: "include" });
      if (!response.ok) throw new Error("Could not sign out");
      setProfileOpen(false);
      router.refresh();
      window.location.href = "/";
    } catch {
      setSigningOut(false);
    }
  }

  return <header className="site-header"><div className="site-nav page-width"><Logo/><nav id="public-navigation" className={`site-nav-pill ${open ? "is-open" : ""}`} aria-label="Main navigation">{[["Features", "/#features"], ["How it works", "/#how-it-works"], ["Community", "/#community"]].map(([label, href]) => <Link key={label} href={href} onClick={() => setOpen(false)}>{label}</Link>)}{!initialUser && <Link href="/login" className="mobile-login" onClick={() => setOpen(false)}>Log in<ArrowUpRight size={15}/></Link>}</nav><div className="site-nav-actions">{initialUser ? <div className="public-profile-menu"><button type="button" className="public-profile-trigger" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => setProfileOpen(!profileOpen)}><Avatar name={initialUser.name} src={initialUser.image || undefined} size={34}/><span className="public-profile-name">{initialUser.name}</span><ChevronDown size={15}/></button>{profileOpen && <div className="public-profile-dropdown" role="menu"><Link href="/profile" role="menuitem" onClick={() => setProfileOpen(false)}><UserRound size={15}/>My profile</Link><Link href="/dashboard" role="menuitem" onClick={() => setProfileOpen(false)}><LayoutDashboard size={15}/>Dashboard</Link><button type="button" role="menuitem" onClick={signOut} disabled={signingOut}><LogOut size={15}/>{signingOut ? "Logging out..." : "Log out"}</button></div>}</div> : <><Link href="/login" className="site-nav-login">Log in</Link><Link href="/register" className="site-nav-join">Join Devnatic<ArrowUpRight size={15}/></Link></>}<button className="site-menu-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="public-navigation" aria-label={open ? "Close navigation" : "Open navigation"}>{open ? <X size={20}/> : <Menu size={20}/>}</button></div></div></header>;
}
