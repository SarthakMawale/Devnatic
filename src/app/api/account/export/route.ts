import { getChatPrisma, getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to export your account." }, { status: 401 });
  try {
    const db = getPrisma(); const chatDb = getChatPrisma();
    const [account, conversationMemberships] = await Promise.all([db.user.findUnique({ where: { id: session.user.id }, select: {
      id: true, name: true, email: true, emailVerified: true, image: true, createdAt: true, updatedAt: true,
      profile: true, userRoles: true, userSkills: { include: { skill: true } }, userInterests: { include: { interest: true } },
      accounts: { select: { providerId: true, createdAt: true } },
      ownedProjects: true, memberships: true, applications: true, posts: true, comments: true, reactions: true, bookmarks: true,
      communityMemberships: true, sentNotifications: true,
      savedProfiles: true, blocksGiven: true, reports: true, achievements: true, endorsementsGiven: true,
      connectionsFrom: true, connectionsTo: true,
    } }), chatDb.conversationMember.findMany({ where: { userId: session.user.id }, select: { conversation: { include: { members: true, messages: true } } } })]);
    const conversations = conversationMemberships.map(({ conversation }) => conversation);
    const messages = conversations.flatMap((conversation) => conversation.messages);
    return Response.json({ exportedAt: new Date().toISOString(), account: account ? { ...account, conversations, messages } : null }, { headers: { "Cache-Control": "private, no-store", "Content-Disposition": 'attachment; filename="devnatic-account-export.json"', "X-Content-Type-Options": "nosniff" } });
  } catch { return setupError(); }
}
