import { z } from "zod";
import { getChatPrisma, getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";

export async function GET(request: Request, context: RouteContext<"/api/conversations/[conversationId]/messages">) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view messages." }, { status: 401 });
  try {
    const { conversationId } = await context.params; const db = getChatPrisma();
    const member = await db.conversationMember.findUnique({ where: { conversationId_userId: { conversationId, userId: session.user.id } }, select: { userId: true } });
    if (!member) return Response.json({ error: "Conversation not found." }, { status: 404 });
    const records = await db.message.findMany({ where: { conversationId, deletedAt: null }, select: { id: true, body: true, createdAt: true, senderId: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50 });
    return Response.json({ data: { messages: records.reverse() } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function PATCH(request: Request, context: RouteContext<"/api/conversations/[conversationId]/messages">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to mark messages as read." }, { status: 401 });
  try {
    const { conversationId } = await context.params;
    const result = await getChatPrisma().conversationMember.updateMany({ where: { conversationId, userId: session.user.id }, data: { lastReadAt: new Date() } });
    if (!result.count) return Response.json({ error: "Conversation not found." }, { status: 404 });
    return Response.json({ data: { success: true } });
  } catch { return setupError(); }
}
export async function POST(request: Request, context: RouteContext<"/api/conversations/[conversationId]/messages">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to send a message." }, { status: 401 });
  if (!rateAllowed(`message:${session.user.id}`, 40)) return Response.json({ error: "You’re sending messages too quickly." }, { status: 429 });
  const parsed = z.object({ body: z.string().trim().min(1).max(5000) }).safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Write a message under 5,000 characters." }, { status: 400 });
  try {
    const { conversationId } = await context.params; const chatDb = getChatPrisma(); const db = getPrisma();
    const members = await chatDb.conversationMember.findMany({ where: { conversationId }, select: { userId: true } });
    if (!members.some((member) => member.userId === session.user.id)) return Response.json({ error: "Conversation not found." }, { status: 404 });
    const others = members.filter((member) => member.userId !== session.user.id).map((member) => member.userId);
    const blocked = await db.userBlock.findFirst({ where: { OR: [{ actorId: session.user.id, targetId: { in: others } }, { actorId: { in: others }, targetId: session.user.id }] }, select: { id: true } });
    if (blocked) return Response.json({ error: "Messaging is unavailable in this conversation." }, { status: 403 });
    const message = await chatDb.$transaction(async (tx) => {
      const created = await tx.message.create({ data: { conversationId, senderId: session.user.id, body: parsed.data.body }, select: { id: true } });
      await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
      return created;
    });
    if (others.length) {
      try {
        await db.notification.createMany({ data: others.map((userId) => ({ userId, kind: "MESSAGE", title: "New message", body: "New message received.", href: `/messages?conversation=${conversationId}` })) });
      } catch { /* The unread chat count remains authoritative if notifications cannot be stored. */ }
    }
    return Response.json({ data: message }, { status: 201 });
  } catch { return setupError(); }
}
