import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed } from "@/server/http";

export async function GET(request: Request) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to search Devnatic." }, { status: 401 });
  if (!rateAllowed(`search:${session.user.id}`, 90)) return Response.json({ error: "Too many searches. Try again shortly." }, { status: 429 });

  const query = new URL(request.url).searchParams.get("q")?.trim().replace(/\s+/g, " ").slice(0, 100) || "";
  if (query.length < 2) return Response.json({ data: { people: [], projects: [], communities: [] } }, { headers: { "Cache-Control": "private, no-store" } });

  try {
    const db = getPrisma();
    const blocked = await db.userBlock.findMany({
      where: { OR: [{ actorId: session.user.id }, { targetId: session.user.id }] },
      select: { actorId: true, targetId: true },
    });
    const excludedUserIds = [...new Set(blocked.map((item) => item.actorId === session.user.id ? item.targetId : item.actorId))];
    const personWhere: Prisma.ProfileWhereInput = {
      AND: [{ OR: [{ discoverable: true }, { userId: session.user.id }] }],
      userId: { notIn: excludedUserIds },
      OR: [
        { username: { contains: query, mode: "insensitive" } },
        { headline: { contains: query, mode: "insensitive" } },
        { bio: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { country: { contains: query, mode: "insensitive" } },
        { user: { is: { name: { contains: query, mode: "insensitive" } } } },
        { user: { is: { userRoles: { some: { role: { contains: query, mode: "insensitive" } } } } } },
        { user: { is: { userSkills: { some: { skill: { name: { contains: query, mode: "insensitive" } } } } } } },
        { user: { is: { userInterests: { some: { interest: { name: { contains: query, mode: "insensitive" } } } } } } },
      ],
    };

    const [people, projects, communities] = await Promise.all([
      db.profile.findMany({
        where: personWhere,
        select: {
          username: true,
          headline: true,
          user: { select: { name: true, image: true, userSkills: { take: 3, select: { skill: { select: { name: true } } } } } },
        },
        orderBy: [{ openToWork: "desc" }, { updatedAt: "desc" }],
        take: 5,
      }),
      db.project.findMany({
        where: {
          deletedAt: null,
          AND: [
            { OR: [{ visibility: "PUBLIC" }, { ownerId: session.user.id }, { members: { some: { userId: session.user.id } } }] },
            { OR: [
              { name: { contains: query, mode: Prisma.QueryMode.insensitive } },
              { description: { contains: query, mode: Prisma.QueryMode.insensitive } },
              { category: { contains: query, mode: Prisma.QueryMode.insensitive } },
            ] },
          ],
        },
        select: { slug: true, name: true, description: true, category: true, status: true, _count: { select: { members: true } } },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        take: 5,
      }),
      db.community.findMany({
        where: {
          AND: [
            { OR: [{ visibility: "PUBLIC" }, { members: { some: { userId: session.user.id } } }] },
            { OR: [
              { name: { contains: query, mode: Prisma.QueryMode.insensitive } },
              { description: { contains: query, mode: Prisma.QueryMode.insensitive } },
            ] },
          ],
        },
        select: { id: true, name: true, description: true, _count: { select: { members: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    return Response.json({
      data: {
        people: people.map(({ username, headline, user }) => ({ username, name: user.name, headline, image: user.image, skills: user.userSkills.map(({ skill }) => skill.name) })),
        projects: projects.map(({ _count, ...project }) => ({ ...project, memberCount: _count.members })),
        communities: communities.map(({ _count, ...community }) => ({ ...community, memberCount: _count.members })),
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return setupError();
  }
}
