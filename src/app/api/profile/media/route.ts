import { Buffer } from "node:buffer";
import { getPrisma } from "@/lib/prisma";
import { profileMediaUrl, type ProfileMediaKind } from "@/lib/profile-media";
import { currentSession } from "@/server/session";
import { rateAllowed, sameOrigin } from "@/server/http";

const MAX_IMAGE_BYTES = 1024 * 1024;
const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function fail(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function validImageType(data: Buffer) {
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.length >= 12 && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

async function readImage(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_IMAGE_BYTES) throw new Error("IMAGE_TOO_LARGE");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("IMAGE_MISSING");
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_IMAGE_BYTES) {
        await reader.cancel();
        throw new Error("IMAGE_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (!total) throw new Error("IMAGE_MISSING");
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), total);
}

async function canViewMedia(userId: string, viewerId: string) {
  if (userId === viewerId) return true;
  const db = getPrisma();
  const profile = await db.profile.findFirst({ where: { userId, discoverable: true }, select: { userId: true } });
  if (!profile) return false;
  const blocked = await db.userBlock.findFirst({ where: { OR: [{ actorId: viewerId, targetId: userId }, { actorId: userId, targetId: viewerId }] }, select: { id: true } });
  return !blocked;
}

export async function GET(request: Request) {
  const session = await currentSession();
  if (!session) return fail("Sign in to view profile images.", 401);
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId") || session.user.id;
  const kind = url.searchParams.get("kind");
  if (!userId || (kind !== "avatar" && kind !== "banner")) return fail("Choose a valid profile image.", 400);
  try {
    if (!(await canViewMedia(userId, session.user.id))) return fail("This profile is not available.", 404);
    const media = await getPrisma().profileMedia.findUnique({ where: { userId }, select: { avatarData: true, avatarMime: true, bannerData: true, bannerMime: true } });
    const body = kind === "avatar" ? media?.avatarData : media?.bannerData;
    const mime = kind === "avatar" ? media?.avatarMime : media?.bannerMime;
    if (!body || !mime || !acceptedTypes.has(mime)) return fail("Profile image not found.", 404);
    return new Response(new Uint8Array(body), { headers: { "Content-Type": mime, "Content-Length": String(body.byteLength), "Cache-Control": "private, max-age=3600, immutable", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" } });
  } catch {
    return fail("Profile image service is unavailable.", 503);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Request origin is invalid.", 403);
  const session = await currentSession();
  if (!session) return fail("Sign in to upload profile images.", 401);
  if (!rateAllowed(`profile-media:${session.user.id}`, 12)) return fail("Too many image changes. Try again shortly.", 429);
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  if (kind !== "avatar" && kind !== "banner") return fail("Choose an avatar or banner.", 400);
  const claimedType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() || "";
  if (!acceptedTypes.has(claimedType)) return fail("Upload a PNG, JPEG, or WebP image.", 415);
  let image: Buffer;
  try {
    image = await readImage(request);
  } catch (cause) {
    if (cause instanceof Error && cause.message === "IMAGE_TOO_LARGE") return fail("Each image must be 1 MB or smaller.", 413);
    return fail("Choose an image file to upload.", 400);
  }
  if (validImageType(image) !== claimedType) return fail("The file contents do not match the selected image type.", 415);

  try {
    const db = getPrisma();
    const existing = await db.profileMedia.findUnique({ where: { userId: session.user.id }, select: { originalAvatarUrl: true } });
    const account = kind === "avatar" ? await db.user.findUnique({ where: { id: session.user.id }, select: { image: true } }) : null;
    const version = Date.now();
    const url = profileMediaUrl(session.user.id, kind as ProfileMediaKind, version);
    const originalAvatarUrl = existing?.originalAvatarUrl ?? (account?.image && /^https?:\/\//i.test(account.image) ? account.image : null);
    await db.$transaction(async (tx) => {
      await tx.profileMedia.upsert({
        where: { userId: session.user.id },
        create: { userId: session.user.id, ...(kind === "avatar" ? { avatarData: new Uint8Array(image), avatarMime: claimedType, originalAvatarUrl } : { bannerData: new Uint8Array(image), bannerMime: claimedType }) },
        update: kind === "avatar" ? { avatarData: new Uint8Array(image), avatarMime: claimedType, originalAvatarUrl } : { bannerData: new Uint8Array(image), bannerMime: claimedType },
      });
      if (kind === "avatar") await tx.user.update({ where: { id: session.user.id }, data: { image: url } });
      else await tx.profile.updateMany({ where: { userId: session.user.id }, data: { bannerUrl: url } });
    });
    return Response.json({ data: { kind, url, maxBytes: MAX_IMAGE_BYTES } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Could not save the image to your profile.", 503);
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return fail("Request origin is invalid.", 403);
  const session = await currentSession();
  if (!session) return fail("Sign in to remove profile images.", 401);
  const kind = new URL(request.url).searchParams.get("kind");
  if (kind !== "avatar" && kind !== "banner") return fail("Choose an avatar or banner.", 400);
  try {
    const db = getPrisma();
    let restoredAvatar: string | null | undefined;
    await db.$transaction(async (tx) => {
      const media = await tx.profileMedia.findUnique({ where: { userId: session.user.id }, select: { originalAvatarUrl: true, avatarMime: true, bannerMime: true } });
      if (kind === "avatar") {
        restoredAvatar = media?.originalAvatarUrl || null;
        await tx.user.update({ where: { id: session.user.id }, data: { image: restoredAvatar } });
        if (media?.avatarMime) await tx.profileMedia.update({ where: { userId: session.user.id }, data: { avatarData: null, avatarMime: null, originalAvatarUrl: null } });
      } else {
        await tx.profile.updateMany({ where: { userId: session.user.id }, data: { bannerUrl: null } });
        if (media?.bannerMime) await tx.profileMedia.update({ where: { userId: session.user.id }, data: { bannerData: null, bannerMime: null } });
      }
      const remaining = await tx.profileMedia.findUnique({ where: { userId: session.user.id }, select: { avatarMime: true, bannerMime: true } });
      if (remaining && !remaining.avatarMime && !remaining.bannerMime) await tx.profileMedia.delete({ where: { userId: session.user.id } });
    });
    return Response.json({ data: { kind, url: kind === "avatar" ? restoredAvatar || null : null } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Could not remove the profile image.", 503);
  }
}
