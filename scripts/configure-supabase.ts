import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";
import { Client } from "pg";

type Row = Record<string, unknown>;

const localPath = resolve(".env.local");
const localText = existsSync(localPath) ? readFileSync(localPath, "utf8") : "";
const sharedValues = existsSync(".env") ? parse(readFileSync(".env")) : {};
const localValues = parse(localText);
const values = { ...sharedValues, ...localValues };
const apply = process.argv.includes("--apply");
const poolerHost = process.argv.find((value) => value.startsWith("--pooler-host="))?.split("=")[1];
const chatTables = ["Conversation", "ConversationMember", "Message"];
const columns: Record<string, string[]> = {
  Conversation: ["id", "directKey", "title", "isGroup", "createdAt", "updatedAt"],
  ConversationMember: ["conversationId", "userId", "joinedAt", "lastReadAt"],
  Message: ["id", "conversationId", "senderId", "body", "attachmentUrl", "attachmentType", "codeLanguage", "deletedAt", "createdAt"],
};
const primaryKeys: Record<string, string[]> = {
  Conversation: ["id"],
  ConversationMember: ["conversationId", "userId"],
  Message: ["id"],
};
const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
const tableName = (value: string) => `public.${quote(value)}`;
const fingerprint = (rows: Row[]) => createHash("sha256").update(rows.map((row) => JSON.stringify(row)).sort().join("\n")).digest("hex");
let stage = "configuration";
let activeTable = "";

function safeUrl(value: string, label: string) {
  const url = new URL(value);
  assert.ok(url.password && !/YOUR[_-](DATABASE[_-])?PASSWORD|USER:PASSWORD@HOST/i.test(decodeURIComponent(url.password)), `${label} must contain the real database password.`);
  return url;
}

function connectionConfiguration() {
  assert.ok(poolerHost && /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(poolerHost), "Pass the exact IPv4 session-pooler hostname from Supabase Connect.");
  assert.ok(values.SUPABASE_DATABASE_URL, "SUPABASE_DATABASE_URL is required.");
  const target = safeUrl(values.SUPABASE_DATABASE_URL, "SUPABASE_DATABASE_URL");
  const project = target.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/)?.[1] || decodeURIComponent(target.username).split(".")[1];
  assert.ok(project && /^[a-z0-9]{20}$/.test(project), "Supabase project reference is invalid.");
  const sourceCandidate = values.DATABASE_URL || "";
  const sourceIsSupabase = /(?:\.pooler\.supabase\.com|\.supabase\.co)$/i.test(new URL(sourceCandidate).hostname);
  const sourceText = sourceIsSupabase ? sharedValues.DATABASE_URL : sourceCandidate;
  assert.ok(sourceText, "Set DATABASE_URL to the existing Neon PostgreSQL database.");
  const neon = safeUrl(sourceText, "Neon DATABASE_URL");
  assert.match(neon.hostname, /\.neon\.tech$/i, "DATABASE_URL must remain the Neon primary database.");
  assert.ok(target.hostname !== neon.hostname, "Neon and Supabase must be separate databases.");
  assert.ok(existsSync("certs/supabase-ca.crt"), "The official Supabase CA certificate is required.");

  const role = decodeURIComponent(target.username).split(".")[0];
  target.hostname = poolerHost;
  target.username = `${role}.${project}`;
  target.port = "5432";
  for (const key of ["sslmode", "sslcert", "sslrootcert", "sslaccept"]) target.searchParams.delete(key);
  target.searchParams.set("sslmode", "verify-full");
  target.searchParams.set("sslrootcert", resolve("certs/supabase-ca.crt"));
  const neonDirect = sharedValues.DIRECT_URL || sourceText;
  assert.match(new URL(neonDirect).hostname, /\.neon\.tech$/i, "DIRECT_URL must also point to Neon.");
  return { sourceText, chatUrl: target.toString(), neonDirect, project };
}

async function counts(client: Client) {
  const names = await client.query<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname='public'");
  const result: Record<string, number> = {};
  for (const table of chatTables) result[table] = names.rows.some((row) => row.tablename === table) ? Number((await client.query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM ${tableName(table)}`)).rows[0].count) : 0;
  const extras = names.rows.map((row) => row.tablename).filter((table) => !chatTables.includes(table)).length;
  return { chat: result, otherPublicTables: extras };
}

async function readRows(client: Client, table: string) {
  const selection = columns[table].map((column) => {
    const identifier = quote(column);
    return /At$/.test(column) || /^(createdAt|updatedAt)$/.test(column) ? `${identifier}::text AS ${identifier}` : identifier;
  }).join(", ");
  return (await client.query<Row>(`SELECT ${selection} FROM ${tableName(table)}`)).rows;
}

async function migrateChatSchema(target: Client) {
  await target.query(`
    CREATE TABLE IF NOT EXISTS ${tableName("Conversation")} (
      "id" TEXT NOT NULL PRIMARY KEY,
      "directKey" TEXT UNIQUE,
      "title" TEXT,
      "isGroup" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ${tableName("ConversationMember")} (
      "conversationId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "lastReadAt" TIMESTAMP(3),
      CONSTRAINT "ConversationMember_pkey" PRIMARY KEY ("conversationId", "userId"),
      CONSTRAINT "ConversationMember_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES ${tableName("Conversation")}("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE TABLE IF NOT EXISTS ${tableName("Message")} (
      "id" TEXT NOT NULL PRIMARY KEY,
      "conversationId" TEXT NOT NULL,
      "senderId" TEXT NOT NULL,
      "body" TEXT NOT NULL,
      "attachmentUrl" TEXT,
      "attachmentType" TEXT,
      "codeLanguage" TEXT,
      "deletedAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES ${tableName("Conversation")}("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE INDEX IF NOT EXISTS "ConversationMember_userId_joinedAt_idx" ON ${tableName("ConversationMember")} ("userId", "joinedAt");
    CREATE INDEX IF NOT EXISTS "Message_conversationId_createdAt_idx" ON ${tableName("Message")} ("conversationId", "createdAt");
  `);

  for (const table of ["ConversationMember", "Message"]) {
    const references = await target.query<{ conname: string }>("SELECT c.conname FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE c.contype='f' AND n.nspname='public' AND t.relname=$1 AND c.confrelid='public.\"User\"'::regclass", [table]).catch(() => ({ rows: [] } as { rows: { conname: string }[] }));
    for (const row of references.rows) await target.query(`ALTER TABLE ${tableName(table)} DROP CONSTRAINT ${quote(row.conname)}`);
  }

  for (const table of chatTables) {
    await target.query(`ALTER TABLE ${tableName(table)} ENABLE ROW LEVEL SECURITY`);
    await target.query(`REVOKE ALL PRIVILEGES ON TABLE ${tableName(table)} FROM PUBLIC`);
    const roles = await target.query<{ rolname: string }>("SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated')");
    for (const role of roles.rows) await target.query(`REVOKE ALL PRIVILEGES ON TABLE ${tableName(table)} FROM ${quote(role.rolname)}`);
  }
}

async function importNeonChat(source: Client, target: Client) {
  for (const table of chatTables) {
    activeTable = table;
    const records = await readRows(source, table);
    const fields = columns[table];
    const primary = primaryKeys[table];
    for (const row of records) {
      const parameters = fields.map((field) => row[field]);
      const placeholders = fields.map((_, index) => `$${index + 1}`).join(", ");
      const conflict = primary.map(quote).join(", ");
      await target.query(`INSERT INTO ${tableName(table)} (${fields.map(quote).join(", ")}) VALUES (${placeholders}) ON CONFLICT (${conflict}) DO NOTHING`, parameters);
    }
    const imported = await readRows(target, table);
    const key = (row: Row) => JSON.stringify(primary.map((field) => row[field]));
    const importedByKey = new Map(imported.map((row) => [key(row), row]));
    const originalRows = records.map((row) => {
      const counterpart = importedByKey.get(key(row));
      assert.ok(counterpart, `${table} row was not copied to Supabase.`);
      return row;
    });
    const copiedRows = records.map((row) => importedByKey.get(key(row))!);
    assert.equal(fingerprint(copiedRows), fingerprint(originalRows), `${table} source row values did not match the Supabase copy.`);
    console.log(`${table}: retained ${imported.length} Supabase rows; verified ${records.length} Neon rows.`);
  }

  const refs = await target.query<{ userId: string }>("SELECT \"userId\" FROM public.\"ConversationMember\" UNION SELECT \"senderId\" FROM public.\"Message\"");
  const userIds = [...new Set(refs.rows.map((row) => row.userId))];
  if (userIds.length) {
    const existing = await source.query<{ id: string }>("SELECT id FROM public.\"User\" WHERE id=ANY($1::text[])", [userIds]);
    assert.deepEqual([...existing.rows.map((row) => row.id)].sort(), [...userIds].sort(), "A chat member or message sender is missing from Neon. Preserve the related Neon accounts before cleanup.");
  }
}

async function verifyOnlyChatTables(target: Client) {
  await target.query(`DO $$ DECLARE t RECORD; BEGIN FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('Conversation','ConversationMember','Message') LOOP EXECUTE format('DROP TABLE public.%I CASCADE', t.tablename); END LOOP; END $$`);
  const tables = await target.query<{ tablename: string; rowsecurity: boolean }>("SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname='public'");
  assert.deepEqual(tables.rows.map((row) => row.tablename).sort(), [...chatTables].sort(), "Supabase must keep only the three DEVNATIC chat tables.");
  assert.ok(tables.rows.every((row) => row.rowsecurity), "Supabase chat tables must keep row-level security enabled.");
}

function writeLocalEnvironment(neonUrl: string, neonDirect: string, chatUrl: string) {
  assert.equal(existsSync(localPath) ? readFileSync(localPath, "utf8") : "", localText, ".env.local changed during setup; preserve edits before switching databases.");
  const backup = `.env.before-chat-supabase-${Date.now()}.local`;
  writeFileSync(backup, localText, { flag: "wx", mode: 0o600 });
  const newline = localText.includes("\r\n") ? "\r\n" : "\n";
  const lines = localText.split(/\r?\n/);
  for (const [key, value] of Object.entries({ DATABASE_URL: neonUrl, DIRECT_URL: neonDirect, SUPABASE_DATABASE_URL: chatUrl })) {
    const index = lines.findIndex((line) => new RegExp(`^[ \\t]*${key}[ \\t]*=`).test(line));
    const next = `${key}=${JSON.stringify(value)}`;
    if (index >= 0) lines[index] = next; else lines.push(next);
  }
  const temporary = `${localPath}.${randomUUID()}.tmp`;
  writeFileSync(temporary, lines.join(newline), { flag: "wx", mode: 0o600 });
  renameSync(temporary, localPath);
  console.log(`Configured Neon as the primary database and Supabase for chat. Previous settings retained in ${backup}.`);
}

async function main() {
  const { sourceText, chatUrl, neonDirect, project } = connectionConfiguration();
  const source = new Client({ connectionString: sourceText, connectionTimeoutMillis: 15_000, statement_timeout: 60_000 });
  const target = new Client({ connectionString: chatUrl, connectionTimeoutMillis: 15_000, statement_timeout: 60_000 });
  let targetTransaction = false;
  try {
    stage = "connect";
    await Promise.all([source.connect(), target.connect()]);
    const [sourceCounts, targetCounts] = await Promise.all([counts(source), counts(target)]);
    console.log(JSON.stringify({ primary: new URL(sourceText).hostname, chat: new URL(chatUrl).hostname, project, neon: sourceCounts, supabase: targetCounts }));
    if (!apply) { console.log("Preflight only. Stop DEVNATIC and rerun with --apply to retain the existing chats, trim Supabase to chat tables, and restore Neon as primary."); return; }

    stage = "chat schema and data transfer";
    await target.query("BEGIN"); targetTransaction = true;
    await target.query("SET LOCAL TIME ZONE 'UTC'");
    await source.query("SET TIME ZONE 'UTC'");
    await migrateChatSchema(target);
    await importNeonChat(source, target);
    await verifyOnlyChatTables(target);
    await target.query("COMMIT"); targetTransaction = false;

    stage = "environment switch";
    writeLocalEnvironment(sourceText, neonDirect, chatUrl);
    console.log("Only Conversation, ConversationMember, and Message remain in the Supabase public schema. Restart DEVNATIC, then run db:check, db:check-auth, and db:check-messages.");
  } finally {
    if (targetTransaction) await target.query("ROLLBACK").catch(() => {});
    await Promise.allSettled([source.end(), target.end()]);
  }
}

main().catch((cause: unknown) => {
  const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "CHAT_SETUP_FAILED";
  console.error(JSON.stringify({ stage, table: activeTable || undefined, errorCode: code, message: cause instanceof Error ? cause.message : "Chat database setup failed." }));
  process.exitCode = 1;
});
