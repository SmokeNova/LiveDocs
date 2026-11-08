# Authentication, Neon and Vercel setup

This slice implements email/password registration, login and logout, database-backed sessions,
route protection, account identity, name changes and editor preferences. It uses Better Auth
1.7.7 and Noom's Argon2id policy: 19 MiB, two iterations, one lane, a random salt per password,
12–128 character passwords. Account verification by OTP and password recovery are now implemented;
historical validation is in EMAIL_REVIEW.md. Read [EMAIL_SETUP.md](EMAIL_SETUP.md) before creating accounts.

Article content now persists in Postgres; see [ARTICLES_SETUP.md](ARTICLES_SETUP.md).
Sharing, public reading and the persisted inbox are implemented; see [SHARING_SETUP.md](SHARING_SETUP.md). Realtime collaboration is in [REALTIME_SETUP.md](REALTIME_SETUP.md). Email changes
are unavailable until their functional slice. Password changes and profile photos are described in
section 5, account deletion in section 6.

## 1. Create the database

Create a Neon Postgres project and database. Choose a region near your Vercel function region.
Use separate Neon branches/databases for development/preview and production.

In Neon's connection dialog, copy both connection strings, retaining `sslmode=require`:

| Variable                 | Value                                                                             | Where needed                           |
| ------------------------ | --------------------------------------------------------------------------------- | -------------------------------------- |
| `DATABASE_URL`           | Neon **pooled** URL; hostname includes `-pooler`                                  | Local app and Vercel runtime           |
| `DATABASE_MIGRATION_URL` | Neon **direct/unpooled** URL                                                      | Local migration command or release job |
| `BETTER_AUTH_SECRET`     | Fresh random secret, at least 32 characters                                       | Local app and Vercel runtime           |
| `BETTER_AUTH_URL`        | Exact app origin: local `http://localhost:3000`, deployment `https://your-domain` | Local app and Vercel runtime           |

These are server variables. None should have a `NEXT_PUBLIC_` prefix. Account emails also require
`RESEND_API_KEY` and `AUTH_EMAIL_FROM`, documented in the email setup. Account authentication runs independently of the realtime server and Redis.

## 2. Configure locally

Use Node.js 24 and the pinned pnpm version. Copy `.env.example` to `.env.local` and replace all
placeholders. Both files live at the repository root. `.env.local` is gitignored.

Generate a secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Then run:

```bash
pnpm install
pnpm db:migrate
pnpm db:check
pnpm dev
```

Visit `/signup`, create an account, verify its OTP, log in, and open `/articles`. The Account menu should show the
actual account details. Change your name and preferences in `/settings`, save, and reload to
verify persistence. Sign out and confirm `/articles` and `/settings` return to `/login`.

Registration requests a verification OTP and does not sign in immediately. Verify your email,
then log in with your password. Existing unverified accounts also need verification. Password
recovery is available from the login page after Resend is configured. The configured target's two explicitly approved legacy accounts were marked verified through a frozen manifest; all later accounts still require OTP. See [SHARING_REVIEW.md](SHARING_REVIEW.md). These flows are validated; see EMAIL_REVIEW.md. Earlier checks were deferred
until the user configured Resend and authorized validation.

## 3. Configure Vercel

Import the repository with the repository root as the project directory. Use Node.js **24.x**,
the Next.js preset, and the normal `pnpm build` command. Set the runtime variables in the table
for the intended environment, then redeploy. Vercel's build may run without secrets, but the
app's auth routes and authenticated pages need valid runtime configuration and migrated tables.

Run `pnpm db:migrate` against the production direct URL **before** allowing users onto that
deployment. Do this explicitly from your local environment or a controlled release job; the
build and request handlers never apply migrations automatically. The migration URL does not
need to be supplied to the running Vercel app.

`BETTER_AUTH_URL` must match the domain used to log in. It is a single canonical origin, with no
path, query or fragment. If testing a Vercel preview, give that deployment its own correct origin
and a development Neon branch. A preview configured with the production origin cannot perform
same-origin authentication correctly. Do not wildcard all `*.vercel.app` origins. Moving to a
custom domain requires updating this value and redeploying.

The app uses host-only HttpOnly, SameSite=Lax cookies, Secure on HTTPS. Sessions expire after
30 days and refresh at most once daily. Session checks read Postgres; logout revokes the stored
session rather than only hiding the UI. The Vercel pool lifecycle uses `attachDatabasePool`.

Database-backed rate limits apply across instances: five login attempts and three registrations
per minute per IP. Vercel uses its trusted `x-vercel-forwarded-for` header. Local development
uses `x-forwarded-for`; a self-hosted proxy would need an explicitly trusted header policy.

## 4. Schema changes and verification

The committed initial migration creates `user`, `session`, `account`, `verification`,
`rate_limit` and `user_profile`. Better Auth uses `verification` for OTP and recovery flows.
Auth schema generation uses a nonconnecting configuration and a random ephemeral
secret; it never needs or copies live credentials.

The next migration adds `articles` and `article_documents`. Apply all committed migrations,
including this one, before using the articles list/editor. See [ARTICLES_SETUP.md](ARTICLES_SETUP.md).

Migration `0002_vengeful_rogue.sql` adds sharing policy, grants and notifications; `0003_simplify_invitation_email.sql` stores each invitation's email status on the share. Apply both before using the current source. The auth logger emits fixed safe messages without raw SQL parameters or session details.

After changing Better Auth configuration that affects schema:

```bash
pnpm auth:generate
pnpm db:generate
pnpm test
```

Review and commit generated SQL and snapshots, then apply with `pnpm db:migrate`. Avoid schema
push commands against production. Existing migration files are append-only once applied.

**Sign-up with an email that already has an account** returns 422 `USER_ALREADY_EXISTS`, and the
form says so on the email field with a link to log in. Better Auth on its own answers with a fake
success when verification is required (to hide which emails have accounts), which sent people to
wait for a code that never came. Clarity won over hiding it here; sign-up's 3-a-minute limit per
IP keeps probing slow. Password reset still answers the same way for every address. Someone who
signed up but never verified logs in instead, which sends a fresh code.

`pnpm test` applies the committed SQL to embedded PostgreSQL and exercises registration,
Argon2id, sessions, invalid credentials, CSRF, rate limits, account isolation and action guards.
It requires no Neon account. A local browser test can optionally use the development-only
PGlite socket CLI; this is an isolated test fixture, never the production database.

Missing environment settings fail validation with variable names without exposing secret
values. Auth service failures return a safe 503 message; workspace failures have a retry screen.
`pnpm db:check` verifies runtime settings, connection and all required tables. If it fails,
check the URLs and apply the migrations before trying to register.

## 5. Password change and profile photo

**Change password** (Settings → Account) calls Better Auth's `changePassword`
(`POST /api/auth/change-password`) with the current password; it's limited to five a minute. The
dialog checks the 12–128 character policy, a different new password and the confirmation first.
"Sign out other devices" (on by default) passes `revokeOtherSessions`; this device stays signed in.

**Profile photos** are stored on Better Auth's `user.image`. `POST /api/account/photo` signs a
one-file upload into `livedocs/avatars/<userId>/`; the browser sends the file straight to
Cloudinary, then `PUT` saves the delivery URL. The server accepts only that person's folder in the
configured cloud with the avatar transformation (`c_fill,g_face,w_256,h_256`), so a photo can never
point elsewhere. Better Auth's own `/update-user` and `/sign-up/email` refuse an `image` field
(`INVALID_PHOTO`), so that route is the only way to set one. Reading checks it again: the account,
the realtime room identity (`avatar`), the article list's People column and the share dialog show a
stored photo only if it's an upload in that person's folder in our cloud (`shownPhoto`); anything
else shows initials, so another person's browser never loads an address someone typed in.

Uploads are limited to 20 tickets per person per day (`PHOTO_UPLOADS_PER_DAY`, on top of the
shared 60 requests a minute). Replacing or removing (`DELETE`) deletes the old file at once, and
also any upload in the folder that was never saved and is over an hour old (Cloudinary accepts a
signed upload for an hour, so a younger one may still be saved from another tab). Deleting the
account deletes the whole folder.

## 6. Account deletion

Settings → Account → **Delete account** opens a dialog that asks for the account password. It calls
Better Auth's `deleteUser` (`POST /api/auth/delete-user`), enabled in `auth-config.ts` with these
restrictions:

- **A password is always required** (`PASSWORD_REQUIRED`). Better Auth would otherwise accept a
  session younger than a day on its own.
- **No emailed-link deletion.** `token` and `callbackURL` are refused, and `/delete-user/callback`
  is disabled.
- **Five attempts a minute** per IP.

`beforeDelete` runs `modules/account/data/account-deletion.ts`, loaded lazily from
`src/server/auth/auth.ts` so ordinary session checks don't load the realtime and Cloudinary
clients. In one transaction that holds the user row:

- **Owned articles are deleted.** Their documents, shares, invitations, notifications and image
  rows cascade.
- **Share rows naming the person on other people's articles are deleted:** active access, pending
  invitations to their address (claimed or not) and access that already ended. Those articles'
  `sharing_revision` advances.
  - For a live article they could open, the realtime server closes their sockets during the
    transaction, as it does for a revoke.
  - If the realtime server fails, the transaction rolls back. The dialog says nothing was removed (503
    `ACCOUNT_DELETION_FAILED`).
- **Their verification rows and account-keyed rate-limit rows are deleted** (`sharing-http:<hash>`,
  `auth-mail:invitation-owner:<id>`). Per-address mail cooldowns stay: they protect the mailbox,
  not the account, and expire within the hour.

After commit, each owned article's realtime room and Cloudinary prefix are deleted, five at a
time. This is best effort and logged, like deleting one article. Shared live rooms also get an
`access` event. Better Auth then deletes the user row, which cascades to sessions, credentials, the
profile and notifications. It also deletes every session and clears the cookie. The browser then
does a full load of `/signup?deleted=1`, which shows a confirmation. Toasts don't survive leaving
the workspace.

Kept on purpose: text the person wrote in other people's articles, and images they uploaded there
(`uploaded_by` becomes null). Running the deletion again after a partial failure finishes the job.

Implementation references: [Better Auth Next.js integration](https://better-auth.com/docs/integrations/next),
[Drizzle adapter](https://better-auth.com/docs/adapters/drizzle),
[database rate limiting](https://better-auth.com/docs/concepts/rate-limit),
[Vercel pool management](https://vercel.com/kb/guide/connection-pooling-with-functions).
