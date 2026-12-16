import { getChatPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view unread messages." }, { status: 401 });
  try {
    const chatDb = getChatPrisma();
    const memberships = await chatDb.conversationMember.findMany({
      where: { userId: session.user.id },
      select: { conversationId: true, lastReadAt: true },
    });
    const unreadMessages = memberships.length
      ? await chatDb.message.count({
          where: {
            deletedAt: null,
            senderId: { not: session.user.id },
            OR: memberships.map((member) => ({
              conversationId: member.conversationId,
              ...(member.lastReadAt ? { createdAt: { gt: member.lastReadAt } } : {}),
            })),
          },
        })
      : 0;
    return Response.json({ data: { unreadMessages } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return setupError();
  }
}
