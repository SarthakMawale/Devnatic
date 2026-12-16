import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const globalForChatPrisma = globalThis as unknown as { chatPrisma?: PrismaClient };

export function getPrisma() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString)
    throw new Error(
      "Database is not configured. Set DATABASE_URL in .env.local.",
    );
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString, max: 5, connectionTimeoutMillis: 15_000, idleTimeoutMillis: 30_000 }),
    });
  }
  return globalForPrisma.prisma;
}

export function getChatPrisma() {
  const connectionString = process.env.SUPABASE_DATABASE_URL;
  if (!connectionString)
    throw new Error(
      "Chat database is not configured. Set SUPABASE_DATABASE_URL in .env.local.",
    );
  if (!globalForChatPrisma.chatPrisma) {
    globalForChatPrisma.chatPrisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString, max: 4, connectionTimeoutMillis: 15_000, idleTimeoutMillis: 30_000 }),
    });
  }
  return globalForChatPrisma.chatPrisma;
}
