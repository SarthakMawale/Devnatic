import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { readJson, sameOrigin } from "@/server/http";

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view notifications." }, { status: 401 });
  try {
    const notifications = await getPrisma().notification.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" }, take: 100 });
    return Response.json({ data: { notifications } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to update notifications." }, { status: 401 });
  const input = z.object({ id: z.string().min(1).max(100).optional() }).safeParse(await readJson(request).catch(() => null));
  if (!input.success) return Response.json({ error: "Invalid notification." }, { status: 400 });
  try {
    await getPrisma().notification.updateMany({ where: { userId: session.user.id, readAt: null, ...(input.data.id ? { id: input.data.id } : {}) }, data: { readAt: new Date() } });
    return Response.json({ data: { success: true } });
  } catch { return setupError(); }
}
