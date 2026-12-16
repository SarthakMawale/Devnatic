import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";
import { accessiblePost } from "@/server/post-access";

export async function GET(_request: Request, context: RouteContext<"/api/posts/[postId]/comments">) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view comments." }, { status: 401 });
  try {
    const { postId } = await context.params;
    if (!await accessiblePost(postId, session.user.id)) return Response.json({ error: "Post unavailable." }, { status: 404 });
    const comments = await getPrisma().comment.findMany({ where: { postId, deletedAt: null, author: { blocksGiven: { none: { targetId: session.user.id } }, blocksReceived: { none: { actorId: session.user.id } } } }, select: { id: true, body: true, createdAt: true, author: { select: { name: true, image: true } } }, orderBy: { createdAt: "asc" }, take: 100 });
    return Response.json({ data: { comments } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function POST(request: Request, context: RouteContext<"/api/posts/[postId]/comments">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to comment." }, { status: 401 });
  if (!rateAllowed(`comment:${session.user.id}`, 20)) return Response.json({ error: "Too many comments. Try again shortly." }, { status: 429 });
  const input = z.object({ body: z.string().trim().min(1).max(2000) }).safeParse(await readJson(request).catch(() => null));
  if (!input.success) return Response.json({ error: "Write a comment of 1–2000 characters." }, { status: 400 });
  try {
    const { postId } = await context.params;
    if (!await accessiblePost(postId, session.user.id)) return Response.json({ error: "Post unavailable." }, { status: 404 });
    const comment = await getPrisma().comment.create({ data: { postId, authorId: session.user.id, body: input.data.body }, select: { id: true } });
    return Response.json({ data: comment }, { status: 201 });
  } catch { return setupError(); }
}
