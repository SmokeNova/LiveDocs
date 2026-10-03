# Authentication and database foundation

Approved scope: email/password authentication and persisted account data, within the existing Next.js application. Carry forward the local Tiptap commits and uncommitted Signal Yellow design work into a new branch based on main.

1. Validate server-only configuration; use Neon Postgres through Drizzle and a transaction-capable node-postgres pool. Commit schema migrations and provide explicit migration/check scripts. No migrations run during application startup or Vercel builds.
2. Mount Better Auth on the Node.js `/api/auth` route. Use Noom's Argon2id parameters, 12–128 character passwords, database sessions, same-origin cookies, origin/CSRF checks and durable database rate limits. Registration signs in immediately. Verification, recovery and OAuth stay deferred.
3. Add login and sign-up forms using existing controls and tokens. Handle validation, pending requests, unavailable service, invalid credentials and rate limits. Preserve a safe local return path.
4. Protect workspace/editor pages with database session checks. A Next.js proxy only provides early redirects. Replace account identity fixtures in the shell/settings with authenticated data; persist name and editor preferences with validation and authenticated server actions.
5. Verify committed migrations and auth lifecycle against embedded PostgreSQL, including hashes, session revocation, invalid credentials, CSRF, rate limiting and account isolation. Run lint, types, production build and desktop/mobile UI review.
6. Push the complete branch and open a PR targeting main. Provide Neon, environment, migration and Vercel setup instructions.
7. Follow-up requested on 3 October 2026: review the auth/account implementation, fix identified issues, make the supplied golden-layers PNG the canonical logo and favicon, and refine only login/sign-up with Impeccable. Center the logo above each form, improve field/error/pending feedback and scope gradient hover light/motion to auth. Update the existing PR. Review evidence is in AUTH_PR_REVIEW.md and AUTH_DESIGN_REVIEW.md.

Article CRUD, durable editor content, sharing permissions, comment removal and realtime synchronization are the next functional slice. Existing article/presence fixtures must not be mistaken for stored user content.
