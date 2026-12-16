import { headers } from "next/headers";
import { getAuth, authConfigured } from "@/lib/auth";
import { PublicNavClient } from "./public-nav-client";

export async function PublicNav() {
  let initialUser: { id: string; name: string; email: string; image?: string | null } | null = null;
  try {
    if (authConfigured()) {
      const session = await getAuth().api.getSession({ headers: await headers() });
      if (session) {
        initialUser = {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image,
        };
      }
    }
  } catch {
    // Keep the public navigation available if auth storage is temporarily unavailable.
  }
  return <PublicNavClient initialUser={initialUser} />;
}
