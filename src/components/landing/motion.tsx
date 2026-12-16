"use client";
import { useEffect, useRef, type ReactNode } from "react";

export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let destroyScroll: (() => void) | undefined;
    void import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({ autoRaf: true, lerp: 0.085, smoothWheel: true, syncTouch: false, anchors: { offset: -90 } });
      document.documentElement.dataset.smoothScroll = "enabled";
      destroyScroll = () => { lenis.destroy(); delete document.documentElement.dataset.smoothScroll; };
    });
    const reveals = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = entry.target as HTMLElement;
        target.animate([{ opacity: 0, transform: "translate3d(0, 16px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }], { duration: 650, delay: Number(target.dataset.delay || 0), easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
        reveals.unobserve(target);
      });
    }, { threshold: 0.12 });
    element.querySelectorAll("[data-reveal]").forEach((target) => reveals.observe(target));
    return () => { cancelled = true; destroyScroll?.(); reveals.disconnect(); };
  }, []);
  return <div className="landing-experience" ref={root}>{children}</div>;
}
