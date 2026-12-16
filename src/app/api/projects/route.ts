import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";
import { currentSession, setupError } from "@/server/session";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";
const projectInput = z.object({ name: z.string().trim().min(3).max(80), description: z.string().trim().min(20).max(5000), category: z.string().trim().min(2).max(60), stack: z.array(z.string().trim().min(1).max(50)).max(30), requiredRoles: z.array(z.string().trim().min(1).max(80)).min(1).max(12), capacity: z.number().int().min(2).max(100), visibility: z.enum(["PUBLIC", "PRIVATE"]), collaborationType: z.enum(["REMOTE", "HYBRID", "IN_PERSON"]).default("REMOTE") });
export async function GET(request: Request) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to browse projects." }, { status: 401 });
  try {
    const url = new URL(request.url); const status = url.searchParams.get("status")?.trim().toUpperCase(); const query = url.searchParams.get("q")?.trim().slice(0, 150);
    const where: Prisma.ProjectWhereInput = { deletedAt: null, AND: [
      { OR: [{ visibility: "PUBLIC" }, { ownerId: session.user.id }, { members: { some: { userId: session.user.id } } }] },
      ...(status ? [{ status }] : []),
      ...(query ? [{ OR: [{ name: { contains: query, mode: Prisma.QueryMode.insensitive } }, { description: { contains: query, mode: Prisma.QueryMode.insensitive } }] }] : []),
    ] };
    const rows = await getPrisma().project.findMany({ where, include: { _count: { select: { members: true } } }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 48 });
    return Response.json({ data: { projects: rows.map(({ _count, ...project }) => ({ ...project, memberCount: _count.members })) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession();
  if (!session) return Response.json({ error: "Sign in to create a project." }, { status: 401 });
  if (!rateAllowed(`project:${session.user.id}`, 10)) return Response.json({ error: "Too many new project requests." }, { status: 429 });
  const parsed = projectInput.safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Check the project details.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  try {
    const slugBase = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 70) || "project";
    const project = await getPrisma().project.create({ data: { ...parsed.data, stack: [...new Set(parsed.data.stack)], requiredRoles: [...new Set(parsed.data.requiredRoles)], slug: `${slugBase}-${crypto.randomUUID().slice(0, 8)}`, status: "RECRUITING", ownerId: session.user.id, members: { create: { userId: session.user.id, role: "OWNER" } } }, select: { id: true, slug: true } });
    return Response.json({ data: project }, { status: 201 });
  } catch { return setupError(); }
}
