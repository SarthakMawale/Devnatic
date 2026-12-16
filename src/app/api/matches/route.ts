import { currentSession, setupError } from "@/server/session";
import { listPublicProfiles } from "@/server/developer-repository";
import { findProfile } from "@/server/profile-repository";
import { rateAllowed } from "@/server/http";
export async function GET() { const session = await currentSession(); if (!session) return Response.json({ error: "Sign in to view matches." }, { status: 401 }); if (!rateAllowed(`matches:${session.user.id}`, 30)) return Response.json({ error: "Too many match refreshes." }, { status: 429 }); try { const [viewer, result] = await Promise.all([findProfile(session.user.id), listPublicProfiles({ viewerId: session.user.id, take: 48 })]); return Response.json({ data: { viewer, matches: viewer ? result.developers : [] } }, { headers: { "Cache-Control": "private, no-store" } }); } catch { return setupError(); } }
