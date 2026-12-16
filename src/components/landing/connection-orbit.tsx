"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { Code2, Fingerprint, GitBranch, Lightbulb, Sparkles, UserRound } from "lucide-react";

const roles = [
  { icon: Code2, label: "The developer", color: "violet" },
  { icon: Fingerprint, label: "The designer", color: "peach" },
  { icon: GitBranch, label: "The engineer", color: "blue" },
  { icon: Sparkles, label: "The AI builder", color: "mint" },
  { icon: Lightbulb, label: "The founder", color: "yellow" },
  { icon: UserRound, label: "The curious one", color: "rose" },
];

/** Abstract roles illustrate connection; these are not fictional member profiles. */
export function ConnectionOrbit({ compact = false }: { compact?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => { element.dataset.visible = String(entry.isIntersecting); }, { rootMargin: "80px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={root} className={`connection-orbit ${compact ? "orbit-compact" : ""}`} role="img" aria-label="An abstract network of developers, designers, engineers, AI builders, founders and curious minds orbiting a shared idea">
    <div className="orbit-ring orbit-ring-outer"/><div className="orbit-ring orbit-ring-middle"/><div className="orbit-ring orbit-ring-inner"/>
    <div className="orbit-core"><span className="orbit-core-mark">d<span>✳</span></span><span>YOUR NEXT IDEA</span></div>
    <div className="orbit-track">{roles.map(({ icon: Icon, label, color }, i) => <div className="orbit-member" key={label} style={{ "--orbit-angle": `${i * 60 - 30}deg` } as CSSProperties}><div className="orbit-upright"><span className={`orbit-avatar-node orbit-${color}`}><Icon size={22} strokeWidth={1.6}/></span><span className="orbit-role-label">{label}</span></div></div>)}</div>
    <span className="orbit-spark orbit-spark-one"/><span className="orbit-spark orbit-spark-two"/>
  </div>;
}
