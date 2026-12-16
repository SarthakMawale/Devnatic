import { config, parse } from "dotenv";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
const connection = process.env.DATABASE_URL;
if (!connection) throw new Error("Set DATABASE_URL first.");
const pooled = new URL(connection);
if (pooled.protocol !== "postgresql:" && pooled.protocol !== "postgres:") throw new Error("Use a PostgreSQL connection URL.");
if (!pooled.hostname.endsWith(".neon.tech")) throw new Error("DATABASE_URL is not a Neon connection.");
const direct = new URL(pooled);
direct.hostname = direct.hostname.replace(/-pooler(?=\.)/, "");
pooled.hostname = direct.hostname.replace(/^(ep-[^.]+)(\.)/, "$1-pooler$2");
pooled.searchParams.set("sslmode", "verify-full");
direct.searchParams.set("sslmode", "verify-full");
const path = ".env.local";
let contents = existsSync(path) ? readFileSync(path, "utf8") : "# Local DEVNATIC configuration. Do not commit.\n";
const overrides: Record<string, string> = { DATABASE_URL: pooled.toString(), DIRECT_URL: direct.toString() };
const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("replace-with")) overrides.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
for (const [key, value] of Object.entries(overrides)) {
  const line = `${key}=${JSON.stringify(value)}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  contents = pattern.test(contents) ? contents.replace(pattern, () => line) : `${contents.trimEnd()}\n${line}\n`;
}
writeFileSync(path, contents, { mode: 0o600 });
const local = parse(contents);
if (!local.DIRECT_URL) throw new Error("Direct connection was not saved.");
console.log("Neon pooled and direct URLs saved to .env.local for the same database. Auth secret is configured. Credentials were not printed.");
