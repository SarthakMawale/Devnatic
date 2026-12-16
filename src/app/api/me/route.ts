import { getAuth, authConfigured } from "@/lib/auth";
import { findProfile } from "@/server/profile-repository";
import { setupError } from "@/server/session";
export async function GET(request: Request) { if (!authConfigured()) return setupError(); try { const session = await getAuth().api.getSession({ headers: request.headers }); if (!session) return Response.json({ error: "Sign in to access your account." }, { status: 401 }); return Response.json({ data: { user: { id: session.user.id, name: session.user.name, email: session.user.email, image: session.user.image }, profile: await findProfile(session.user.id) } }, { headers: { "Cache-Control": "private, no-store" } }); } catch { return setupError(); } }
