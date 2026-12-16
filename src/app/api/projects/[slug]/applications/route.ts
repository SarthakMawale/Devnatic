import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";

export async function GET(_request: Request, context: RouteContext<"/api/projects/[slug]/applications">) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to view applications." }, { status: 401 });
  try {
    const { slug } = await context.params; const db = getPrisma();
    const project = await db.project.findUnique({ where: { slug, ownerId: session.user.id, deletedAt: null }, select: { id: true } });
    if (!project) return Response.json({ error: "Project unavailable." }, { status: 404 });
    const applications = await db.projectApplication.findMany({ where: { projectId: project.id, status: "PENDING" }, select: { id: true, message: true, user: { select: { name: true } } }, orderBy: { createdAt: "asc" }, take: 100 });
    return Response.json({ data: { applications } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}

export async function POST(request: Request, context: RouteContext<"/api/projects/[slug]/applications">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to apply to a project." }, { status: 401 });
  if (!rateAllowed(`application:${session.user.id}`, 10)) return Response.json({ error: "Too many project requests." }, { status: 429 });
  const parsed = z.object({ message: z.string().trim().max(1500).default("") }).safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Application message is invalid." }, { status: 400 });
  try {
    const { slug } = await context.params; const db = getPrisma();
    const project = await db.project.findUnique({ where: { slug, deletedAt: null, visibility: "PUBLIC" }, include: { members: { where: { userId: session.user.id }, select: { userId: true } } } });
    if (!project) return Response.json({ error: "Project unavailable." }, { status: 404 });
    if (project.members.length || project.status !== "RECRUITING") return Response.json({ error: "You are already a member or this project is not recruiting." }, { status: 409 });
    const existing = await db.projectApplication.findUnique({ where: { projectId_userId: { projectId: project.id, userId: session.user.id } } });
    if (existing?.status === "PENDING") return Response.json({ error: "Your request is already pending." }, { status: 409 });
    const application = await db.$transaction(async (tx) => {
      const row = await tx.projectApplication.upsert({ where: { projectId_userId: { projectId: project.id, userId: session.user.id } }, create: { projectId: project.id, userId: session.user.id, message: parsed.data.message }, update: { message: parsed.data.message, status: "PENDING" } });
      await tx.notification.create({ data: { userId: project.ownerId, kind: "PROJECT_APPLICATION", title: "New project application", body: `${session.user.name} would like to join ${project.name}.`, href: `/projects/${project.slug}` } });
      return { id: row.id };
    });
    return Response.json({ data: application }, { status: 201 });
  } catch { return setupError(); }
}

export async function PATCH(request: Request, context: RouteContext<"/api/projects/[slug]/applications">) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to review applications." }, { status: 401 });
  const input = z.object({ id: z.string().min(1).max(100), action: z.enum(["ACCEPT", "REJECT"]) }).safeParse(await readJson(request).catch(() => null));
  if (!input.success) return Response.json({ error: "Invalid application action." }, { status: 400 });
  try {
    const { slug } = await context.params;
    const result = await getPrisma().$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { slug, ownerId: session.user.id, deletedAt: null }, select: { id: true, capacity: true, name: true } });
      if (!project) return { error: "Project unavailable.", status: 404 };
      const application = await tx.projectApplication.findUnique({ where: { id: input.data.id, projectId: project.id, status: "PENDING" } });
      if (!application) return { error: "This request has already been reviewed.", status: 409 };
      if (input.data.action === "ACCEPT") {
        const count = await tx.projectMember.count({ where: { projectId: project.id } });
        if (count >= project.capacity) return { error: "The project team is full.", status: 409 };
        await tx.projectMember.upsert({ where: { projectId_userId: { projectId: project.id, userId: application.userId } }, create: { projectId: project.id, userId: application.userId }, update: {} });
      }
      await tx.projectApplication.update({ where: { id: application.id }, data: { status: input.data.action === "ACCEPT" ? "ACCEPTED" : "REJECTED" } });
      await tx.notification.create({ data: { userId: application.userId, kind: "APPLICATION_REVIEWED", title: input.data.action === "ACCEPT" ? "You joined a project" : "Project application update", body: `Your application to ${project.name} was ${input.data.action === "ACCEPT" ? "accepted" : "declined"}.`, href: `/projects/${slug}` } });
      return { error: null, status: 200 };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (result.error) return Response.json({ error: result.error }, { status: result.status });
    return Response.json({ data: { success: true } });
  } catch (cause) {
    if (cause instanceof Prisma.PrismaClientKnownRequestError && cause.code === "P2034") return Response.json({ error: "The team changed during this request. Refresh and try again." }, { status: 409 });
    return setupError();
  }
}
