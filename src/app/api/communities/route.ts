import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";

const input = z.object({ name: z.string().trim().min(3).max(80), description: z.string().trim().min(20).max(1000) });

export async function GET(request: Request) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to browse communities." }, { status: 401 });
  try {
    const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100);
    const rows = await getPrisma().community.findMany({
      where: { AND: [
        { OR: [{ visibility: "PUBLIC" }, { members: { some: { userId: session.user.id } } }] },
        ...(query ? [{ OR: [{ name: { contains: query, mode: "insensitive" as const } }, { description: { contains: query, mode: "insensitive" as const } }] }] : []),
      ] },
      include: { _count: { select: { members: true } }, members: { where: { userId: session.user.id }, select: { role: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    });
    return Response.json({ data: { communities: rows.map(({ members, _count, ...community }) => ({ ...community, joined: members.length > 0, memberCount: _count.members })) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to create a community." }, { status: 401 });
  if (!rateAllowed(`community:${session.user.id}`, 5)) return Response.json({ error: "Too many new communities. Try again shortly." }, { status: 429 });
  const parsed = input.safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Use a name of 3–80 characters and a description of 20–1000 characters." }, { status: 400 });
  try {
    const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "community"}-${crypto.randomUUID().slice(0, 8)}`;
    const community = await getPrisma().community.create({ data: { ...parsed.data, slug, visibility: "PUBLIC", members: { create: { userId: session.user.id, role: "OWNER" } } }, select: { id: true } });
    return Response.json({ data: community }, { status: 201 });
  } catch { return setupError(); }
}
