import assert from "node:assert/strict";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 15_000 }) });
  const rollback = new Error("TEST_ROLLBACK");
  const marker = `devnatic-storage-check-${crypto.randomUUID()}`;
  try {
    try {
      await db.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { name: "Storage verification", email: `${marker}@example.invalid` } });
        const account = await tx.account.create({ data: { accountId: user.id, providerId: "credential", userId: user.id } });
        const session = await tx.session.create({ data: { userId: user.id, token: marker, expiresAt: new Date(Date.now() + 60_000) } });
        const verification = await tx.verification.create({ data: { identifier: marker, value: "storage verification", expiresAt: new Date(Date.now() + 60_000) } });
        for (const row of [user, account, session, verification]) assert.match(row.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        throw rollback;
      }, { timeout: 30_000 });
    } catch (cause) { if (cause !== rollback) throw cause; }
    assert.equal(await db.user.count({ where: { email: `${marker}@example.invalid` } }), 0);
    assert.equal(await db.verification.count({ where: { identifier: marker } }), 0);
    console.log("Auth storage passed: User, Account, Session, and Verification IDs generated without supplied IDs. Transaction rolled back; no test accounts or content retained.");
  } finally { await db.$disconnect(); }
}
main().catch(() => { console.error("Auth storage check failed. Verify migrations and database configuration."); process.exitCode = 1; });
