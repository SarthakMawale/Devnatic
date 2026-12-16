import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { sameOrigin } from "@/server/http";
import { accessiblePost } from "@/server/post-access";

export async function POST(request: Request, context: RouteContext<"/api/posts/[postId]/bookmark">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to bookmark posts." }, { status: 401 });
  try {
    const { postId } = await context.params; const db = getPrisma();
    if (!await accessiblePost(postId, session.user.id)) return Response.json({ error: "Post unavailable." }, { status: 404 });
    const where = { userId_postId: { userId: session.user.id, postId } };
    const existing = await db.bookmark.findUnique({ where });
    if (existing) await db.bookmark.delete({ where });
    else await db.bookmark.create({ data: { userId: session.user.id, postId } });
    return Response.json({ data: { bookmarked: !existing } });
  } catch { return setupError(); }
}
