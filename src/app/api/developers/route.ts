import { currentSession, setupError } from "@/server/session";
import { listPublicProfiles } from "@/server/developer-repository";
import { rateAllowed } from "@/server/http";
export async function GET(request: Request) {
  const session = await currentSession(); if (!session) return Response.json({ error: "Sign in to discover developers." }, { status: 401 });
  if (!rateAllowed(`discover:${session.user.id}`, 90)) return Response.json({ error: "Too many searches. Try again shortly." }, { status: 429 });
  try { const url = new URL(request.url); const query = url.searchParams.get("q")?.trim().slice(0, 100) || undefined; const role = url.searchParams.get("role")?.slice(0, 80) || undefined; const skill = url.searchParams.get("skill")?.slice(0, 80) || undefined; const availability = url.searchParams.get("availability")?.slice(0, 40) || undefined; const result = await listPublicProfiles({ viewerId: session.user.id, query, role, skill, availability, take: 36 }); return Response.json({ data: result }, { headers: { "Cache-Control": "private, no-store" } }); } catch { return setupError(); }
}
