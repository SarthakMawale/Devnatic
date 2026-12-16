import { getAuth } from "@/lib/auth";
import { headers } from "next/headers";

export async function currentSession() {
  try { return await getAuth().api.getSession({ headers: await headers() }); }
  catch { return null; }
}
export function setupError(message = "Database and account services are not configured. Copy .env.example to .env.local, set credentials, and apply migrations.") { return Response.json({ error: message, setup: true }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
