import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";
const input = z.object({ body: z.string().trim().min(1).max(5000), category: z.enum(["PROJECT_SHOWCASE", "BUILD_IN_PUBLIC", "QUESTION", "LEARNING", "OPEN_SOURCE", "TECHNICAL_DISCUSSION", "ANNOUNCEMENT"]) });
export async function GET(request: Request) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view the community feed." }, { status: 401 });
  try {
    const url = new URL(request.url); const category = url.searchParams.get("category");
    const page = z.coerce.number().int().min(1).max(1000).safeParse(url.searchParams.get("page") || 1);
    if (!page.success) return Response.json({ error: "Invalid page." }, { status: 400 });
    const db = getPrisma();
    const posts = await db.post.findMany({
      where: { deletedAt: null, author: { blocksGiven: { none: { targetId: session.user.id } }, blocksReceived: { none: { actorId: session.user.id } } }, ...(category === "SAVED" ? { bookmarks: { some: { userId: session.user.id } } } : category ? { category } : {}) },
      include: { author: { select: { name: true, image: true, profile: { select: { username: true, headline: true } } } }, _count: { select: { comments: { where: { deletedAt: null } }, reactions: true } }, reactions: { where: { userId: session.user.id, kind: "LIKE" }, select: { kind: true } }, bookmarks: { where: { userId: session.user.id }, select: { userId: true } } },
      orderBy: { createdAt: "desc" }, take: 30, skip: (page.data - 1) * 30,
    });
    return Response.json({ data: { posts: posts.map(({ _count, reactions, bookmarks, ...post }) => ({ ...post, commentCount: _count.comments, likeCount: _count.reactions, liked: reactions.length > 0, bookmarked: bookmarks.length > 0 })) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to publish a post." }, { status: 401 });
  if (!rateAllowed(`post:${session.user.id}`, 10)) return Response.json({ error: "Too many posts. Try again later." }, { status: 429 });
  const parsed = input.safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Check the post text and category.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  try { const post = await getPrisma().post.create({ data: { authorId: session.user.id, ...parsed.data }, select: { id: true } }); return Response.json({ data: post }, { status: 201 }); } catch { return setupError(); }
}
