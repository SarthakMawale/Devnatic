import assert from "node:assert/strict";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

class StorageCheckRollback extends Error {}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || /YOUR[_-](DATABASE[_-])?PASSWORD|USER:PASSWORD@HOST/i.test(decodeURIComponent(connectionString))) {
    throw new Error("Set DATABASE_URL with a real PostgreSQL password in .env.local first.");
  }
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 1, connectionTimeoutMillis: 15_000 }) });
  const marker = crypto.randomUUID();
  let conversationId = "";
  try {
    try {
      await client.$transaction(async (tx) => {
        const sender = await tx.user.create({ data: { name: "Message storage verification", email: `storage-${marker}@example.invalid` } });
        const conversation = await tx.conversation.create({ data: { members: { create: { userId: sender.id } } } });
        conversationId = conversation.id;
        const message = await tx.message.create({ data: { conversationId, senderId: sender.id, body: `Persistence check ${marker}` } });
        const stored = await tx.message.findUnique({ where: { id: message.id }, include: { conversation: { select: { members: { select: { userId: true } } } } } });
        assert.equal(stored?.body, `Persistence check ${marker}`);
        assert.equal(stored?.senderId, sender.id);
        assert.equal(stored?.conversationId, conversationId);
        assert.equal(stored?.conversation.members[0]?.userId, sender.id);
        assert.ok(stored?.createdAt instanceof Date);
        throw new StorageCheckRollback();
      }, { timeout: 30_000, maxWait: 15_000 });
    } catch (cause) {
      if (!(cause instanceof StorageCheckRollback)) throw cause;
    }
    assert.equal(await client.conversation.count({ where: { id: conversationId } }), 0);
    assert.equal(await client.user.count({ where: { email: `storage-${marker}@example.invalid` } }), 0);
    console.log(`Message create/read and conversation membership checks passed on ${new URL(connectionString).hostname}.`);
    console.log("Transaction rollback verified. No test account, conversation, message, or notification was retained.");
  } finally { await client.$disconnect(); }
}

main().catch((cause: unknown) => {
  console.error(cause instanceof Error && cause.message.startsWith("Set DATABASE_URL") ? cause.message : "Message storage check failed. Verify DATABASE_URL, the real database password, connectivity, and migrations.");
  process.exitCode = 1;
});
