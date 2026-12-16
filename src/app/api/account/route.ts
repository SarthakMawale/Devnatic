import { z } from "zod";
import { getChatPrisma, getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { readJson, sameOrigin } from "@/server/http";

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to delete your account." }, { status: 401 });
  if (Date.now() - new Date(session.session.createdAt).getTime() > 5 * 60_000) return Response.json({ error: "Sign out and sign in again, then delete your account within five minutes." }, { status: 403 });
  const input = z.object({ confirmation: z.literal("DELETE MY ACCOUNT") }).safeParse(await readJson(request).catch(() => null));
  if (!input.success) return Response.json({ error: "Type DELETE MY ACCOUNT to confirm." }, { status: 400 });
  try {
    const chatDb = getChatPrisma();
    await chatDb.$transaction(async (tx) => {
      await tx.message.deleteMany({ where: { senderId: session.user.id } });
      await tx.conversationMember.deleteMany({ where: { userId: session.user.id } });
      await tx.conversation.deleteMany({ where: { members: { none: {} } } });
    });
    await getPrisma().$transaction(async (tx) => {
      await tx.project.deleteMany({ where: { ownerId: session.user.id } });
      await tx.community.deleteMany({ where: { members: { some: { userId: session.user.id, role: "OWNER" } } } });
      await tx.user.delete({ where: { id: session.user.id } });
    });
    return Response.json({ data: { deleted: true } });
  } catch { return setupError(); }
}
