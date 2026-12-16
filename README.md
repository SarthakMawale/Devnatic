<<<<<<< HEAD
# DEVNATIC

A developer networking and collaboration app built with Next.js App Router, React, TypeScript, PostgreSQL, Prisma 7, Better Auth, and Resend. The interface keeps a dark editorial style. Member content comes from PostgreSQL; empty or unavailable services show explicit states.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in your own values. Existing environment files are ignored by Git.
3. Supply a PostgreSQL `DATABASE_URL`. Set `DIRECT_URL` when migrations need a direct connection instead of a pooler.
4. Set `BETTER_AUTH_URL` to `http://localhost:3000` and generate a random `BETTER_AUTH_SECRET` with at least 32 characters. For example: `node -p "require('node:crypto').randomBytes(32).toString('hex')"`.
5. Run `npm run db:generate`, then `npm run db:deploy` to apply the checked-in migrations to your database.
6. Run `npm run dev` and open http://localhost:3000. Restart after changing environment variables.

Prisma CLI loads `.env.local` before `.env`; environment variables already supplied by the host take precedence. `npm run db:migrate -- --name <change>` creates future migrations against your development database.

## Supabase PostgreSQL

See [Supabase setup and migration](docs/supabase.md) for the verified session-pooler configuration. `DATABASE_URL` selects the active application database; adding only `SUPABASE_DATABASE_URL` supplies setup input and does not switch the runtime by itself.

The setup helper copies existing users, sessions, conversations, messages, and related app data together, verifies row counts and contents, and switches `.env.local` after success. It keeps the source database and a private environment backup. Connections verify the official Supabase CA certificate; app tables use row security and deny direct access to public Data API roles.

```sh
npm run db:setup-supabase -- --pooler-host=YOUR_SESSION_POOLER_HOST
# Stop the app before applying the verified transfer.
npm run db:setup-supabase -- --pooler-host=YOUR_SESSION_POOLER_HOST --apply
npm run db:check
npm run db:check-auth
npm run db:check-messages
```

## Neon PostgreSQL (alternative)

Create or select a project in https://console.neon.tech using the region closest to the app deployment. In **Connect**, select the intended branch, database, and role. Copy the connection string with **Connection pooling** enabled into `DATABASE_URL`. Copy the connection string with pooling disabled into `DIRECT_URL`. Both must refer to the same database and branch. Keep Neon's SSL query parameters and URL-encoded password intact.

The app uses Prisma's PostgreSQL adapter with a bounded connection pool. No additional Neon driver is needed. Migration commands use `DIRECT_URL`; runtime queries use `DATABASE_URL`.

```sh
npm run db:check
npm run db:deploy
npm run db:check
```

The connection check reports the database name and table count without printing credentials. Neon login, project provisioning, and the first live migration require access to your Neon account. Never commit connection strings or paste database passwords into source files.

If you have only set `DATABASE_URL`, `npm run db:setup-neon` derives its matching direct/pooled URLs, writes them to `.env.local`, generates an auth secret if missing or still a placeholder, and applies migrations. `.env.local` overrides `.env`; make future connection changes there. The helper keeps SSL hostname verification enabled.

## Email and OAuth

Email signup requires `RESEND_API_KEY` and `MAIL_FROM` with a verified Resend sender domain. Passwords are hashed by Better Auth; email verification is required. Password recovery uses `/forgot-password` and `/reset-password`.

Google sign-in requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Configure a Google Web OAuth client with this authorized redirect URI:

```text
http://localhost:3000/api/auth/callback/google
```

Use your real HTTPS origin in production. The optional GitHub integration uses `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `/api/auth/callback/github`.

Email and Google authentication share the same user when both emails match and are verified. Better Auth requires the existing local email to be verified before implicit account linking and forbids linking different email addresses. Email signup first: verify the email, then continue with Google. Google signup first: request a password reset for that email to set a credential on the existing account. Google sign-in must return a verified email. Duplicate email signup does not create another user.

Validate these scenarios with live credentials before deployment:

- Email signup, verification, login, logout, and password reset.
- Verified email signup followed by Google sign-in: the user ID and profile stay the same.
- Google signup followed by password recovery and email login: the user ID stays the same.
- An unverified local account must verify its email before linking; different emails remain separate accounts.
- Connection acceptance and direct messaging, including read state and notifications.
- Project creation, application review, capacity limits, and private project access.
- Export contains no password hashes, session tokens, or OAuth tokens; account deletion requires a session created within five minutes.

## Implemented features

- Account-backed profile onboarding, discoverability, skill and interest filters, and saved profiles.
- Global search with a focused popup, background blur, real people/project/community results, keyboard navigation, and recent searches per account in the current browser.
- Explainable profile matching with adjustable weights and current IANA time zone offsets.
- Connection requests and accepted-connection direct conversations.
- Server-stored messages, read state, and notifications. Refresh messages to retrieve new replies.
- Public or private projects, join requests, owner approval, team capacity, and status changes.
- Community creation and membership.
- Feed posts, reactions, saved posts, and comment threads.
- Account export and deletion. Deleting an account also deletes its owned projects and communities with their shared data.

The marketplace, payments, file attachments, group project chat, automatic message delivery updates, and community discussion spaces are not implemented. Matching is a deterministic heuristic and calls no external AI model. No fake members, project listings, posts, activity totals, or browser-local demo store are used.

## Checks

```sh
npm run db:validate
npm run db:check
npm run db:check-auth
npm run db:check-messages
npm run typecheck
npm run lint
npm test
npm run build
```

Unit tests cover profile validation, time zone and matching behavior, request origin checks, JSON size limits, and rate limiting. `db:check-auth` verifies database-generated UUIDs for all four auth models in a rolled-back transaction. Restart the dev server after regenerating Prisma following schema changes; hot reload can retain an old client. Database migrations and live OAuth/email flows require external services and credentials. Rate limits currently use bounded process memory; deploy a shared limiter before running multiple app instances. Publish deployment-specific operating terms, privacy contacts, and moderation procedures before opening registration to the public.
=======
# Devnatic
>>>>>>> cd38d9ee7f49f69d2106c3f164bc31a170bb253b
