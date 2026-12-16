import Link from "next/link";
import Image from "next/image";
import type { SVGProps } from "react";

export function Github(props: SVGProps<SVGSVGElement> & { size?: number }) {
  const { size = 20, ...rest } = props;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.19c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.12-3.06 0 0 .96-.31 3.16 1.18a11.1 11.1 0 0 1 5.75 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.77.12 3.06.73.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.42.36.78 1.06.78 2.14v3.2c0 .31.21.67.79.56A11.5 11.5 0 0 0 12 .7Z"/></svg>;
}
export function Logo({ small = false }: { small?: boolean }) {
  return <Link href="/" className={`brand ${small ? "brand-small" : ""}`} aria-label="DEVNATIC home"><Image className="brand-image" src="/images/Devnatic%20Logo.png" alt="" aria-hidden="true" width={2176} height={722} sizes={small ? "160px" : "(max-width: 760px) 174px, 224px"} loading={small ? "lazy" : "eager"}/></Link>;
}
export function Avatar({ name = "", src, size = 44, className = "" }: { name?: string; src?: string; size?: number; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
  if (src && (/^https:\/\//i.test(src) || (src.startsWith("/") && !src.startsWith("//")))) return <svg className={`avatar ${className}`} width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={`${name || "Member"} profile image`} style={{ display: "block", flex: "0 0 auto", width: size, height: size, aspectRatio: "1 / 1", borderRadius: "50%", overflow: "hidden", clipPath: "circle(50%)" }}><image href={src} x="0" y="0" width="80" height="80" preserveAspectRatio="xMidYMid slice"/></svg>;
  return <span className={`avatar avatar-initials ${className}`} role="img" aria-label={`${name || "Member"} profile initials`} style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * .32)) }}>{initials}</span>;
}
