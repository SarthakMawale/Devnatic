import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { readJson, sameOrigin } from "@/server/http";

export async function GET(_request: Request, context: RouteContext<"/api/projects/[slug]">) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view project details." }, { status: 401 });
  try {
    const { slug } = await context.params;
    const record = await getPrisma().project.findUnique({ where: { slug, deletedAt: null }, include: { _count: { select: { members: true } }, members: { where: { userId: session.user.id }, select: { role: true } }, applications: { where: { userId: session.user.id }, select: { status: true } } } });
    if (!record || (record.visibility === "PRIVATE" && record.members.length === 0)) return Response.json({ error: "Project unavailable." }, { status: 404 });
    const { _count, applications, ...project } = record;
    return Response.json({ data: { project: { ...project, memberCount: _count.members, isOwner: record.ownerId === session.user.id, applicationStatus: applications[0]?.status || null } } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function PATCH(request: Request, context: RouteContext<"/api/projects/[slug]">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to update a project." }, { status: 401 });
  const input = z.object({ status: z.enum(["IDEA", "PLANNING", "RECRUITING", "IN_PROGRESS", "COMPLETED", "PAUSED"]) }).safeParse(await readJson(request).catch(() => null));
  if (!input.success) return Response.json({ error: "Invalid project status." }, { status: 400 });
  try {
    const { slug } = await context.params;
    const result = await getPrisma().project.updateMany({ where: { slug, ownerId: session.user.id, deletedAt: null }, data: input.data });
    if (!result.count) return Response.json({ error: "Project unavailable." }, { status: 404 });
    return Response.json({ data: { success: true } });
  } catch { return setupError(); }
}
