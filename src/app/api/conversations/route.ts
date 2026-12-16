import { z } from "zod";
import { getChatPrisma, getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view conversations." }, { status: 401 });
  try {
    const [memberships, users] = await Promise.all([
      getChatPrisma().conversationMember.findMany({ where: { userId: session.user.id }, select: { conversation: { select: { id: true, title: true, updatedAt: true, members: { select: { userId: true } }, messages: { where: { deletedAt: null }, select: { body: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 } } } }, orderBy: { conversation: { updatedAt: "desc" } }, take: 100 }),
      getPrisma().user.findMany({ select: { id: true, name: true, image: true } }),
    ]);
    const usersById = new Map(users.map((user) => [user.id, user]));
    const conversations = memberships.map(({ conversation }) => {
      const otherId = conversation.members.find((member) => member.userId !== session.user.id)?.userId;
      const other = otherId ? usersById.get(otherId) : undefined;
      return { id: conversation.id, name: conversation.title || other?.name || "Conversation", image: other?.image || null, updatedAt: conversation.updatedAt.toISOString(), lastMessage: conversation.messages[0] || null };
    });
    return Response.json({ data: { conversations } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to start a conversation." }, { status: 401 });
  if (!rateAllowed(`conversation:${session.user.id}`, 20)) return Response.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  const parsed = z.object({ username: z.string().min(3).max(24).regex(/^[a-z0-9_]+$/) }).safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Provide a valid username." }, { status: 400 });
  try {
    const db = getPrisma(); const profile = await db.profile.findUnique({ where: { username: parsed.data.username }, select: { userId: true } });
    if (!profile || profile.userId === session.user.id) return Response.json({ error: "This member is not available." }, { status: 404 });
    const key = [session.user.id, profile.userId].sort().join(":");
    const connected = await db.connection.findUnique({ where: { pairKey: key } });
    if (connected?.status !== "ACCEPTED") return Response.json({ error: "Connect first. Messaging opens after the request is accepted." }, { status: 403 });
    const blocked = await db.userBlock.findFirst({ where: { OR: [{ actorId: session.user.id, targetId: profile.userId }, { actorId: profile.userId, targetId: session.user.id }] }, select: { id: true } });
    if (blocked) return Response.json({ error: "Messaging is unavailable for this member." }, { status: 403 });
    const conversation = await getChatPrisma().conversation.upsert({ where: { directKey: key }, create: { directKey: key, members: { create: [{ userId: session.user.id }, { userId: profile.userId }] } }, update: {}, select: { id: true } });
    return Response.json({ data: conversation }, { status: 201 });
  } catch { return setupError(); }
}
