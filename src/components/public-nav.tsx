"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "./brand";

export function PublicNav() {
  const [open, setOpen] = useState(false);
  return <header className="site-header"><div className="site-nav page-width"><Logo/><nav id="public-navigation" className={`site-nav-pill ${open ? "is-open" : ""}`} aria-label="Main navigation">{[["Features", "/#features"], ["How it works", "/#how-it-works"], ["Community", "/#community"]].map(([label, href]) => <Link key={label} href={href} onClick={() => setOpen(false)}>{label}</Link>)}<Link href="/login" className="mobile-login" onClick={() => setOpen(false)}>Log in<ArrowUpRight size={15}/></Link></nav><div className="site-nav-actions"><Link href="/login" className="site-nav-login">Log in</Link><Link href="/register" className="site-nav-join">Join Devnatic<ArrowUpRight size={15}/></Link><button className="site-menu-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="public-navigation" aria-label={open ? "Close navigation" : "Open navigation"}>{open ? <X size={20}/> : <Menu size={20}/>}</button></div></div></header>;
}
