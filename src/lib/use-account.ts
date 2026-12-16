"use client";
import { useEffect, useState } from "react";
import type { Developer } from "./types";
export function useAccount() {
  const [result, setResult] = useState<{ user: { id: string; name: string; email: string; image?: string | null }; profile: Developer | null } | null>(null);
  useEffect(() => { let active = true; fetch("/api/me", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((payload) => { if (active && payload?.data) setResult(payload.data); }).catch(() => {}); return () => { active = false; }; }, []);
  return result;
}
