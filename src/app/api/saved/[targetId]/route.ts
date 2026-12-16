import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { sameOrigin } from "@/server/http";

export async function GET(_request: Request, context: RouteContext<"/api/saved/[targetId]">) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view saved profiles." }, { status: 401 });
  try {
    const { targetId } = await context.params;
    const saved = await getPrisma().savedProfile.findUnique({ where: { userId_targetId: { userId: session.user.id, targetId } }, select: { targetId: true } });
    return Response.json({ data: { saved: Boolean(saved) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function POST(request: Request, context: RouteContext<"/api/saved/[targetId]">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to save profiles." }, { status: 401 });
  try {
    const { targetId } = await context.params; const db = getPrisma();
    if (targetId === session.user.id) return Response.json({ error: "You cannot save your own profile." }, { status: 400 });
    const target = await db.profile.findFirst({ where: { userId: targetId, discoverable: true, user: { blocksGiven: { none: { targetId: session.user.id } }, blocksReceived: { none: { actorId: session.user.id } } } }, select: { id: true } });
    if (!target) return Response.json({ error: "Profile unavailable." }, { status: 404 });
    await db.savedProfile.upsert({ where: { userId_targetId: { userId: session.user.id, targetId } }, create: { userId: session.user.id, targetId }, update: {} });
    return Response.json({ data: { saved: true } });
  } catch { return setupError(); }
}
export async function DELETE(request: Request, context: RouteContext<"/api/saved/[targetId]">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to update saved profiles." }, { status: 401 });
  try {
    const { targetId } = await context.params;
    await getPrisma().savedProfile.deleteMany({ where: { userId: session.user.id, targetId } });
    return Response.json({ data: { saved: false } });
  } catch { return setupError(); }
}
