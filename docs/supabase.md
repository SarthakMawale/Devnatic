# Supabase PostgreSQL

DEVNATIC uses PostgreSQL through Prisma. Accounts, conversation memberships, messages, projects, and notifications use the database selected by `DATABASE_URL`.

The project's `.env.local` takes precedence over `.env`. To move an existing installation, keep its current `DATABASE_URL` and add the target database connection as `SUPABASE_DATABASE_URL`:

```dotenv
SUPABASE_DATABASE_URL="postgresql://postgres:YOUR_DATABASE_PASSWORD@db.etntcqvtonfcaslsrgzy.supabase.co:5432/postgres"
```

Replace `YOUR_DATABASE_PASSWORD` locally with the actual database password, URL-encoding special characters. In Supabase, open **Connect**, select **Direct**, then **Session pooler**, and copy the exact pooler hostname. The direct endpoint may be IPv6-only; the shared session pooler supports IPv4. Its cluster index cannot be inferred from the region.

The public CA in `certs/supabase-ca.crt` comes from the dashboard's **Database Settings** under **SSL configuration**. Download the certificate there. Runtime connections verify both the certificate chain and hostname. The migration URL uses Prisma's corresponding strict SSL options.

First inspect the source and target without changing either database:

```powershell
npm run db:setup-supabase -- --pooler-host=YOUR_SESSION_POOLER_HOST
```

Stop the app to prevent writes during the transfer, then apply:

```powershell
npm run db:setup-supabase -- --pooler-host=YOUR_SESSION_POOLER_HOST --apply
```

The setup script applies the schema to Supabase, enables row security, revokes app-table access from public API roles, and copies all 32 app tables in foreign-key order. It verifies each table's row count and contents before committing. Existing users, login sessions, connections, projects, and conversation memberships move together with the messages they reference. It refuses to overwrite populated target app tables and retains the source database.

Only after successful verification does it write the active `DATABASE_URL`, `DIRECT_URL`, and normalized `SUPABASE_DATABASE_URL` into `.env.local`. It retains a private `.env.before-supabase-*.local` configuration backup. The migration URL's certificate path is generated for the machine running the command.

Restart the app, then verify:

```powershell
npm run db:check
npm run db:check-auth
npm run db:check-messages
```

`db:check-messages` verifies message creation, reading, sender identity, and conversation membership inside a transaction, then verifies that the test records were rolled back. It sends no message to another member.

Chat messages are written by `POST /api/conversations/[conversationId]/messages` and read by `GET` on the same route. The server requires conversation membership and checks blocked members before sending. New messages, conversation updates, and notifications are written together in a database transaction. Message bodies are stored in PostgreSQL's `Message` table.

App tables are accessed through the authenticated DEVNATIC server. Supabase's anonymous and authenticated Data API roles have no direct access to account or chat tables. The server database owner continues to use the existing authorization checks in the API routes.
