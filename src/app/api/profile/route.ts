import { getAuth } from "@/lib/auth";
import { profileInput } from "@/lib/profile-schema";
import { findProfile, saveProfile } from "@/server/profile-repository";
import { rateAllowed, readJson, sameOrigin } from "@/server/http";

function unavailable() { return Response.json({ message: "Profile service is unavailable. Configure the database and auth secret, then apply migrations.", code: "PROFILE_SERVICE_UNAVAILABLE" }, { status: 503 }); }
export async function GET(request: Request) {
  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    if (!session) return Response.json({ message: "Sign in to view your profile." }, { status: 401 });
    return Response.json({ data: { profile: await findProfile(session.user.id), isOwn: true } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return unavailable(); }
}
export async function PUT(request: Request) {
  if (!sameOrigin(request)) return Response.json({ message: "Request origin is invalid." }, { status: 403 });
  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    if (!session) return Response.json({ message: "Sign in to update your profile." }, { status: 401 });
    if (!rateAllowed(`profile:${session.user.id}`)) return Response.json({ message: "Too many updates. Try again in a minute." }, { status: 429 });
    const parsed = profileInput.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ message: "Some profile details are invalid.", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    return Response.json({ profile: await saveProfile(session.user.id, parsed.data) });
  } catch (cause) {
    if (cause && typeof cause === "object" && "code" in cause && cause.code === "P2002") return Response.json({ message: "That username is already in use." }, { status: 409 });
    if (cause instanceof Error && ["INVALID_JSON", "INVALID_CONTENT_TYPE", "PAYLOAD_TOO_LARGE"].includes(cause.message)) return Response.json({ message: "Provide a valid JSON profile under 32 KB." }, { status: cause.message === "PAYLOAD_TOO_LARGE" ? 413 : 400 });
    return unavailable();
  }
}
