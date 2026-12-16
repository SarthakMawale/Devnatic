import { after } from "next/server";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getPrisma } from "./prisma";
import { mailConfigured, sendAuthEmail } from "@/server/mail";

let instance: ReturnType<typeof createAuth> | undefined;
export function authConfigured() { return Boolean(process.env.DATABASE_URL && !/USER:PASSWORD@HOST|YOUR_(ROLE|PASSWORD|ENDPOINT|REGION)/.test(process.env.DATABASE_URL) && process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_SECRET.length >= 32 && !process.env.BETTER_AUTH_SECRET.startsWith("replace-with")); }
export function getAuth() { if (!instance) instance = createAuth(); return instance; }
function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Set a BETTER_AUTH_SECRET with at least 32 characters.");
  const socialProviders = {
    ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET ? { github: { clientId: process.env.GITHUB_CLIENT_ID, clientSecret: process.env.GITHUB_CLIENT_SECRET, requireEmailVerification: true } } : {}),
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, requireEmailVerification: true } } : {}),
  };
  return betterAuth({
    appName: "DEVNATIC", baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000", secret,
    database: prismaAdapter(getPrisma(), { provider: "postgresql", transaction: true }),
    emailAndPassword: { enabled: true, requireEmailVerification: true, disableSignUp: !mailConfigured(), revokeSessionsOnPasswordReset: true, sendResetPassword: async ({ user, url }) => { after(async () => { try { await sendAuthEmail(user.email, "Reset your DEVNATIC password", `Use this link to reset your password: ${url}`); } catch { console.error("Auth reset email delivery failed."); } }); } },
    emailVerification: { sendOnSignUp: true, sendOnSignIn: true, autoSignInAfterVerification: true, sendVerificationEmail: async ({ user, url }) => { after(async () => { try { await sendAuthEmail(user.email, "Verify your DEVNATIC email", `Verify your email here: ${url}`); } catch { console.error("Auth verification email delivery failed."); } }); } },
    socialProviders, rateLimit: { enabled: true, window: 60, max: 30, customRules: { "/sign-in/email": { window: 60, max: 8 }, "/sign-up/email": { window: 60, max: 5 }, "/request-password-reset": { window: 60, max: 3 } } },
    account: { encryptOAuthTokens: true, accountLinking: { enabled: true, requireLocalEmailVerified: true, trustedProviders: [], allowDifferentEmails: false } }, session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 }, advanced: { database: { generateId: "uuid" } },
  });
}
