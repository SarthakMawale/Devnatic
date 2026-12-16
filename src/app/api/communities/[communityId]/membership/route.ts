import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { sameOrigin } from "@/server/http";

async function updateMembership(request: Request, context: RouteContext<"/api/communities/[communityId]/membership">, join: boolean) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to manage community membership." }, { status: 401 });
  try {
    const { communityId } = await context.params;
    const db = getPrisma();
    const community = await db.community.findUnique({ where: { id: communityId, visibility: "PUBLIC" }, select: { id: true } });
    if (!community) return Response.json({ error: "Community unavailable." }, { status: 404 });
    const where = { communityId_userId: { communityId, userId: session.user.id } };
    if (join) await db.communityMember.upsert({ where, create: { communityId, userId: session.user.id }, update: {} });
    else {
      const member = await db.communityMember.findUnique({ where });
      if (member?.role === "OWNER") return Response.json({ error: "Community owners must remain members." }, { status: 409 });
      await db.communityMember.deleteMany({ where: { communityId, userId: session.user.id } });
    }
    return Response.json({ data: { joined: join } });
  } catch { return setupError(); }
}
export async function POST(request: Request, context: RouteContext<"/api/communities/[communityId]/membership">) { return updateMembership(request, context, true); }
export async function DELETE(request: Request, context: RouteContext<"/api/communities/[communityId]/membership">) { return updateMembership(request, context, false); }
