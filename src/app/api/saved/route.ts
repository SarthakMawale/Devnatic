import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { toDeveloper, profileIncludes } from "@/server/developer-repository";

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view saved profiles." }, { status: 401 });
  try {
    const records = await getPrisma().savedProfile.findMany({ where: { userId: session.user.id, target: { profile: { discoverable: true }, blocksGiven: { none: { targetId: session.user.id } }, blocksReceived: { none: { actorId: session.user.id } } } }, include: { target: { include: { profile: { include: profileIncludes() } } } }, orderBy: { createdAt: "desc" }, take: 100 });
    return Response.json({ data: { developers: records.flatMap((record) => record.target.profile ? [toDeveloper(record.target.profile)] : []) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
