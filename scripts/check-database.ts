import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || /USER:PASSWORD@HOST|YOUR[_-](ROLE|PASSWORD|DATABASE[_-]PASSWORD|ENDPOINT|REGION)/i.test(decodeURIComponent(connectionString))) throw new Error("Set a real PostgreSQL connection string, including the database password, in DATABASE_URL in .env.local first.");
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 15_000, max: 2 }) });
  try {
    const result = await client.$queryRaw<{ database: string; tables: number }[]>`SELECT current_database() AS database, (SELECT COUNT(*)::int FROM information_schema.tables WHERE table_schema = 'public') AS tables`;
    console.log(`Prisma connected: ${result[0].database}. Public tables: ${result[0].tables}.`);
    if (result[0].tables === 0) console.log("Run npm run db:deploy to create the DEVNATIC schema.");
    else {
      await Promise.all([client.user.count(), client.profile.count(), client.project.count(), client.post.count(), client.conversation.count(), client.message.count(), client.notification.count()]);
      console.log("Prisma model queries passed: users, profiles, projects, posts, conversations, messages, notifications.");
    }
  } finally { await client.$disconnect(); }
}
main().catch((cause: unknown) => {
  const message = cause instanceof Error && cause.message.startsWith("Set a real PostgreSQL") ? cause.message : "Database connection failed. Check the PostgreSQL host, password, network access, SSL configuration, and applied migrations.";
  console.error(message);
  process.exitCode = 1;
});
