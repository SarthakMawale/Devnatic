import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";
import { mailConfigured } from "@/server/mail";

async function handler(request: Request) {
  try {
    if (["/sign-up/email", "/request-password-reset", "/send-verification-email"].some((path) => new URL(request.url).pathname.endsWith(path)) && !mailConfigured()) return Response.json({ message: "Email service is unavailable. Configure a verified email sender before using email signup or recovery." }, { status: 503 });
    return await toNextJsHandler(getAuth())[
      request.method === "GET" ? "GET" : "POST"
    ](request);
  } catch {
    return Response.json(
      { message: "Account services are unavailable. Configure the database and authentication credentials, then apply migrations.", code: "AUTH_NOT_CONFIGURED" },
      { status: 503 },
    );
  }
}

export const GET = handler;
export const POST = handler;
