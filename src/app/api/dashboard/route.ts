import { currentSession, setupError } from "@/server/session";
import { listPublicProfiles } from "@/server/developer-repository";
import { findProfile } from "@/server/profile-repository";
import { getChatPrisma, getPrisma } from "@/lib/prisma";
import { compatibility } from "@/lib/matching";

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view your workspace." }, { status: 401 });
  try {
    const db = getPrisma(); const chatDb = getChatPrisma();
    const [profile, candidates, openProjects, memberships] = await Promise.all([
      findProfile(session.user.id), listPublicProfiles({ viewerId: session.user.id, take: 48 }),
      db.project.count({ where: { status: "RECRUITING", visibility: "PUBLIC", deletedAt: null } }),
      chatDb.conversationMember.findMany({ where: { userId: session.user.id }, select: { conversationId: true, lastReadAt: true } }),
    ]);
    const unreadMessages = memberships.length ? await chatDb.message.count({ where: { deletedAt: null, senderId: { not: session.user.id }, OR: memberships.map((member) => ({ conversationId: member.conversationId, ...(member.lastReadAt ? { createdAt: { gt: member.lastReadAt } } : {}) })) } }) : 0;
    const recommendations = profile ? candidates.developers.map((person) => ({ person, score: compatibility(profile, person).score })).sort((a, b) => b.score - a.score).slice(0, 3).map(({ person }) => person) : [];
    return Response.json({ data: { profile, recommendations, openProjects, unreadMessages } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
