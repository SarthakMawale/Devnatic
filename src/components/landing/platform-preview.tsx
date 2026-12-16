"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bookmark, Check, Code2, Fingerprint, GitBranch, Layers3, MessageCircle, Plus, Search, Sparkles, Users } from "lucide-react";

const panels = [
  { id: "people", label: "Discover", icon: Users, title: "Good people. Great possibilities.", text: "A shared interest. A different skill. Find the person who brings your idea a little further.", href: "/discover", action: "Explore the network" },
  { id: "matches", label: "Your matches", icon: Sparkles, title: "More than a shared tech stack.", text: "Skills, interests, availability. Connections that make sense, with the reasons right there.", href: "/matches", action: "Find your matches" },
  { id: "projects", label: "Projects", icon: GitBranch, title: "Every big idea starts somewhere.", text: "Describe what you’re building, share the roles you need, and make room for a great team.", href: "/projects", action: "Find your next project" },
];
export function PlatformPreview() {
  const [active, setActive] = useState("people");
  const panel = panels.find((item) => item.id === active) || panels[0];
  return <div className="platform-preview">
    <div className="preview-window-bar"><div className="window-dots" aria-hidden="true"><i/><i/><i/></div><span>devnatic / your next chapter</span><span className="preview-window-note">A LOOK INSIDE</span></div>
    <div className="preview-body"><aside className="preview-sidebar"><span className="preview-wordmark">devnatic<span>.</span></span><span className="preview-nav-label">YOUR WORKSPACE</span><div className="preview-tabs" role="tablist" aria-label="Preview the platform">{panels.map(({ id, label, icon: Icon }) => <button role="tab" id={`preview-tab-${id}`} aria-selected={active === id} aria-controls="preview-panel" tabIndex={active === id ? 0 : -1} key={id} className={active === id ? "active" : ""} onClick={() => setActive(id)} onKeyDown={(event) => { if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return; event.preventDefault(); const index = panels.findIndex((item) => item.id === active); const next = event.key === "Home" ? 0 : event.key === "End" ? panels.length - 1 : (index + (["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : -1) + panels.length) % panels.length; setActive(panels[next].id); document.getElementById(`preview-tab-${panels[next].id}`)?.focus(); }}><Icon size={15}/>{label}</button>)}</div><div className="preview-nav-static" aria-hidden="true"><span><MessageCircle size={15}/>Conversations</span><span><Bookmark size={15}/>Saved profiles</span></div><span className="preview-sidebar-foot"><span className="preview-you">Y</span>Your next chapter<ArrowUpRight size={13}/></span></aside>
    <div className="preview-main" role="tabpanel" id="preview-panel" aria-labelledby={`preview-tab-${active}`} tabIndex={0}><div className="preview-content-bar"><span><span className="little-star">✳</span> BUILT AROUND YOU</span><Search size={15}/></div><div className="preview-panel-heading"><h2>{panel.title}</h2><p>{panel.text}</p></div><div className={`preview-diagram preview-diagram-${active}`} aria-hidden="true"><span className="diagram-line line-one"/><span className="diagram-line line-two"/><span className="diagram-line line-three"/><div className="diagram-node diagram-you"><Fingerprint size={23}/><span>You</span></div><div className="diagram-center"><span className="diagram-center-symbol"><Plus size={21}/></span><span>Shared possibility</span></div><div className="diagram-node diagram-them">{active === "projects" ? <Layers3 size={23}/> : active === "matches" ? <Sparkles size={23}/> : <Code2 size={23}/>}<span>{active === "projects" ? "Your next project" : "A new perspective"}</span></div></div><div className="preview-footer"><span><Check size={12}/> Different strengths. Better together.</span><Link href={panel.href}>{panel.action}<ArrowUpRight size={13}/></Link></div></div>
    </div>
  </div>;
}
