import { getPrisma } from "@/lib/prisma";

export async function accessiblePost(postId: string, userId: string) {
  const db = getPrisma();
  const post = await db.post.findUnique({ where: { id: postId, deletedAt: null }, select: { authorId: true } });
  if (!post) return false;
  const blocked = await db.userBlock.findFirst({ where: { OR: [{ actorId: userId, targetId: post.authorId }, { actorId: post.authorId, targetId: userId }] }, select: { id: true } });
  return !blocked;
}
