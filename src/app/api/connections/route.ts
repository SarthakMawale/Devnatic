import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";
import { currentSession, setupError } from "@/server/session";
import { profileIncludes, toDeveloper } from "@/server/developer-repository";
const createInput = z.object({ targetUsername: z.string().min(3).max(24).regex(/^[a-z0-9_]+$/) });
const updateInput = z.object({ id: z.string().min(1).max(100), action: z.enum(["ACCEPT", "REJECT", "CANCEL", "REMOVE"]) });
const pairKey = (a: string, b: string) => [a, b].sort().join(":");
export async function GET(request: Request) {
  const session = await currentSession(); if (!session) return Response.json({ error: "Sign in to view connections." }, { status: 401 });
  try {
    const db = getPrisma();
    const username = new URL(request.url).searchParams.get("username");
    if (username) {
      const target = await db.profile.findUnique({ where: { username, discoverable: true }, select: { userId: true } });
      if (!target) return Response.json({ error: "Profile unavailable." }, { status: 404 });
      const row = await db.connection.findUnique({ where: { pairKey: pairKey(session.user.id, target.userId) } });
      const relationship = row?.status === "ACCEPTED" ? "ACCEPTED" : row?.status === "PENDING" ? (row.fromUserId === session.user.id ? "OUTGOING" : "INCOMING") : "NONE";
      return Response.json({ data: { relationship } }, { headers: { "Cache-Control": "private, no-store" } });
    }
    const rows = await db.connection.findMany({ where: { OR: [{ fromUserId: session.user.id }, { toUserId: session.user.id }] }, include: { fromUser: { include: { profile: { include: profileIncludes() } } }, toUser: { include: { profile: { include: profileIncludes() } } } }, orderBy: { updatedAt: "desc" }, take: 200 });
    const mapPerson = (user: (typeof rows)[number]["fromUser"]) => user.profile ? toDeveloper(user.profile) : null;
    const incoming = rows.filter((row) => row.toUserId === session.user.id && row.status === "PENDING").flatMap((row) => { const person = mapPerson(row.fromUser); return person ? [{ id: row.id, person }] : []; });
    const outgoing = rows.filter((row) => row.fromUserId === session.user.id && row.status === "PENDING").flatMap((row) => { const person = mapPerson(row.toUser); return person ? [{ id: row.id, person }] : []; });
    const connections = rows.filter((row) => row.status === "ACCEPTED").flatMap((row) => { const person = mapPerson(row.fromUserId === session.user.id ? row.toUser : row.fromUser); return person ? [person] : []; });
    return Response.json({ data: { incoming, outgoing, connections } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return setupError(); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession(); if (!session) return Response.json({ error: "Sign in to send a connection request." }, { status: 401 });
  if (!rateAllowed(`connections:${session.user.id}`, 20)) return Response.json({ error: "Too many connection requests. Try again shortly." }, { status: 429 });
  const input = createInput.safeParse(await readJson(request).catch(() => null)); if (!input.success) return Response.json({ error: "Provide a valid public username." }, { status: 400 });
  try {
    const db = getPrisma(); const target = await db.profile.findUnique({ where: { username: input.data.targetUsername, discoverable: true }, select: { userId: true } });
    if (!target) return Response.json({ error: "This profile is not available for connections." }, { status: 404 });
    if (target.userId === session.user.id) return Response.json({ error: "You cannot connect with your own profile." }, { status: 400 });
    const blocked = await db.userBlock.findFirst({ where: { OR: [{ actorId: session.user.id, targetId: target.userId }, { actorId: target.userId, targetId: session.user.id }] } });
    if (blocked) return Response.json({ error: "Connection requests are unavailable." }, { status: 404 });
    const pair = pairKey(session.user.id, target.userId); const existing = await db.connection.findUnique({ where: { pairKey: pair } });
    if (existing) return Response.json({ error: existing.status === "ACCEPTED" ? "You’re already connected." : "A request for this profile already exists." }, { status: 409 });
    const connection = await db.$transaction(async (tx) => {
      const row = await tx.connection.create({ data: { fromUserId: session.user.id, toUserId: target.userId, pairKey: pair, status: "PENDING" } });
      await tx.notification.create({ data: { userId: target.userId, kind: "CONNECTION_REQUEST", title: "A developer wants to connect", body: `${session.user.name} sent a connection request.`, href: "/network" } });
      return row;
    });
    return Response.json({ data: { id: connection.id, status: connection.status } }, { status: 201 });
  } catch { return setupError(); }
}
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request origin is invalid." }, { status: 403 });
  const session = await currentSession(); if (!session) return Response.json({ error: "Sign in to update a connection." }, { status: 401 });
  const input = updateInput.safeParse(await readJson(request).catch(() => null)); if (!input.success) return Response.json({ error: "Invalid connection action." }, { status: 400 });
  try {
    const db = getPrisma(); const connection = await db.connection.findUnique({ where: { id: input.data.id } }); if (!connection) return Response.json({ error: "Connection request not found." }, { status: 404 });
    if (input.data.action === "ACCEPT" || input.data.action === "REJECT") {
      if (connection.toUserId !== session.user.id || connection.status !== "PENDING") return Response.json({ error: "You cannot update this request." }, { status: 403 });
      await db.connection.update({ where: { id: connection.id }, data: { status: input.data.action === "ACCEPT" ? "ACCEPTED" : "REJECTED" } });
      if (input.data.action === "ACCEPT") await db.notification.create({ data: { userId: connection.fromUserId, kind: "CONNECTION_ACCEPTED", title: "Connection request accepted", body: `${session.user.name} accepted your request.`, href: "/network" } });
    } else {
      if (input.data.action === "CANCEL" ? connection.fromUserId !== session.user.id : ![connection.fromUserId, connection.toUserId].includes(session.user.id)) return Response.json({ error: "You cannot update this request." }, { status: 403 });
      if (input.data.action === "CANCEL" && connection.status !== "PENDING") return Response.json({ error: "Only pending requests can be cancelled." }, { status: 409 });
      if (input.data.action === "REMOVE" && connection.status !== "ACCEPTED") return Response.json({ error: "Only accepted connections can be removed." }, { status: 409 });
      await db.connection.delete({ where: { id: connection.id } });
    }
    return Response.json({ data: { success: true } });
  } catch { return setupError(); }
}
