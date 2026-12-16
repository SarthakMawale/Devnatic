import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Fingerprint, GitBranch, Layers3, MessageCircle, ShieldCheck, Sparkles, Users, Zap } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Logo } from "@/components/brand";
import { LandingMotion } from "@/components/landing/motion";
import { ConnectionOrbit } from "@/components/landing/connection-orbit";
import { PlatformPreview } from "@/components/landing/platform-preview";

const features = [
  { icon: Users, title: "People who get your ideas.", text: "Find developers, designers, and creators by what they know and what they want to build.", href: "/discover" },
  { icon: Sparkles, title: "A little more chemistry.", text: "Discover complementary skills, shared interests, and clear reasons behind every match.", href: "/matches" },
  { icon: GitBranch, title: "Your next first commit.", text: "Bring an idea. Find your team. Or join a project that could use your perspective.", href: "/projects" },
  { icon: MessageCircle, title: "Start with a hello.", text: "Connect first, then talk ideas, trade feedback, and figure out what comes next.", href: "/messages" },
  { icon: Layers3, title: "Find your little corner.", text: "Join communities around a shared curiosity. Share your work and learn in good company.", href: "/communities" },
  { icon: ShieldCheck, title: "Your profile. Your choice.", text: "Decide how you show up. Choose your visibility, save profiles, and manage your information.", href: "/privacy" },
];
const steps = [
  { icon: Fingerprint, title: "Make it you.", text: "A few skills, a little about yourself, and what you’re here to build. Start with the real you." },
  { icon: Users, title: "Find your people.", text: "Discover a different perspective. Send a thoughtful connection request. See what clicks." },
  { icon: Zap, title: "Build something real.", text: "Start a conversation, join a project, or bring your own idea. Good things begin with a first step." },
];

export default function Home() {
  return <LandingMotion>
    <PublicNav/>
    <main id="main-content" className="clean-landing">
      <section className="clean-hero page-width" id="top">
        <div className="hero-dot-field dot-field-left" aria-hidden="true"/><div className="hero-dot-field dot-field-right" aria-hidden="true"/>
        <span className="clean-eyebrow" data-reveal><span className="little-star">✳</span>A home for people who build<ArrowUpRight size={12}/></span>
        <h1 data-reveal data-delay="40">Your next great idea starts<br className="hero-break"/> with the <span>right people.</span></h1>
        <p className="clean-hero-description" data-reveal data-delay="80">Meet developers, designers, and curious minds.<br className="hero-break"/> Find your people. Build your team. Make something real.</p>
        <div className="clean-hero-actions" data-reveal data-delay="120"><Link href="/register" className="clean-button clean-button-primary">Find your people<ArrowUpRight size={16}/></Link><Link href="/discover" className="clean-button clean-button-secondary">Explore the network<ArrowRight size={15}/></Link></div>
        <span className="hero-understatement" data-reveal>Different skills. Shared possibility.</span>
        <div className="hero-product" data-reveal data-delay="160"><PlatformPreview/></div>
        <a className="hero-scroll-note" href="#features">A LITTLE LOOK AT WHAT’S POSSIBLE<ArrowDown size={13}/></a>
      </section>

      <section className="clean-section page-width" id="features">
        <div className="clean-heading" data-reveal><span className="clean-kicker">GOOD PEOPLE. GREAT POSSIBILITIES.</span><h2>Everything you need.<br/><span>To build what’s next.</span></h2><p>From the first “hey” to the first launch.<br/>A little less searching. A lot more doing.</p></div>
        <div className="capability-grid">{features.map(({ icon: Icon, title, text, href }, i) => <Link href={href} className="capability-card" key={title} data-reveal data-delay={(i % 3) * 60}><span className="capability-icon"><Icon size={21} strokeWidth={1.4}/></span><h3>{title}</h3><p>{text}</p><ArrowUpRight size={16} className="capability-arrow"/></Link>)}</div>
      </section>

      <section className="connection-section page-width" id="connections">
        <div className="connection-copy" data-reveal><span className="clean-kicker">SOMEWHERE, YOUR PEOPLE ARE BUILDING.</span><h2>A different skill.<br/>A shared spark.<br/><span>A good connection.</span></h2><p>You don’t need the same toolkit to make a great team. Just a little common ground, a new perspective, and something worth making.</p><ul><li><Check size={15}/> Skills that complement yours</li><li><Check size={15}/> Goals that point in the same direction</li><li><Check size={15}/> Real people, at their own pace</li></ul><Link href="/matching" className="clean-text-link">A closer look at matching<ArrowUpRight size={16}/></Link></div>
        <div className="connection-art" data-reveal><ConnectionOrbit/><div className="orbit-legend"><span className="legend-dot"/>Different strengths. One shared orbit.</div></div>
      </section>

      <section className="clean-section page-width" id="how-it-works"><div className="clean-heading" data-reveal><span className="clean-kicker">FROM STRANGER TO CO-CREATOR</span><h2>Great things start <span>simply.</span></h2></div><div className="simple-steps">{steps.map(({ icon: Icon, title, text }, i) => <article key={title} data-reveal data-delay={i * 70}><div className="simple-step-top"><span>0{i + 1}</span><Icon size={23} strokeWidth={1.4}/></div><h3>{title}</h3><p>{text}</p></article>)}</div></section>

      <section className="community-editorial page-width" id="community"><div className="community-symbol" aria-hidden="true"><span>&lt;/&gt;</span><span>✳</span><span>⌘</span><span>↗</span></div><div className="community-editorial-copy" data-reveal><span className="clean-kicker">DIFFERENT PATHS. SAME BUILDER ENERGY.</span><h2>Code it. Prompt it.<br/><span>Just create it.</span></h2><p>Your first side project or your fifth startup. Hand-written code or an AI-assisted flow. There’s room for every kind of builder here.</p><Link href="/communities" className="clean-button clean-button-secondary">Find your corner<ArrowUpRight size={16}/></Link></div></section>

      <section className="clean-section story-section page-width" id="story"><div className="story-mark" aria-hidden="true">✳</div><div data-reveal><span className="clean-kicker">WHY WE’RE HERE</span><h2>A home for people<br/><span>who make things happen.</span></h2><p>Good ideas shouldn’t stay in a notes app. And finding someone to build with shouldn’t feel like a full-time job.</p><p>DEVNATIC brings the people, the projects, and the first conversations a little closer together. A place for your curiosity to find good company.</p><Link href="/about" className="clean-text-link">A little more about us<ArrowUpRight size={16}/></Link></div></section>

      <section className="clean-final-cta page-width"><span className="clean-kicker" data-reveal>YOUR NEXT CHAPTER STARTS HERE.</span><h2 data-reveal>You bring the idea.<br/><span>Find the people who get it.</span></h2><p data-reveal>Somewhere out there, someone is ready to build with you.</p><Link href="/register" className="clean-button clean-button-primary" data-reveal>Let’s build something<ArrowUpRight size={16}/></Link><span className="cta-small">A LITTLE CURIOSITY GOES A LONG WAY.</span></section>
    </main>
    <footer className="clean-footer page-width"><div className="clean-footer-top"><Logo/><p>A home for people who build.</p><div><Link href="/discover">Discover</Link><Link href="/projects">Projects</Link><Link href="/communities">Community</Link></div></div><div className="clean-footer-bottom"><span>© 2026 Devnatic.</span><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div><span>Made for possibility.<span className="little-star">✳</span></span></div></footer>
  </LandingMotion>;
}
