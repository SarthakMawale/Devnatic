import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { toDeveloper, profileIncludes } from "@/server/developer-repository";
export async function GET(_request: Request, context: RouteContext<"/api/developers/[username]">) {
  const session = await currentSession(); if (!session) return Response.json({ error: "Sign in to view member profiles." }, { status: 401 });
  try { const { username } = await context.params; const record = await getPrisma().profile.findUnique({ where: { username, discoverable: true }, include: profileIncludes() }); if (!record) return Response.json({ error: "This profile is not available." }, { status: 404 }); const blocked = await getPrisma().userBlock.findFirst({ where: { OR: [{ actorId: session.user.id, targetId: record.userId }, { actorId: record.userId, targetId: session.user.id }] } }); if (blocked) return Response.json({ error: "This profile is not available." }, { status: 404 }); return Response.json({ data: { profile: toDeveloper(record), isOwn: session.user.id === record.userId } }, { headers: { "Cache-Control": "private, no-store" } }); } catch { return setupError(); }
}
