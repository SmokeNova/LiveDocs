# Account emails, verification and password recovery

Delivered and validated in PR #5. Sharing now uses this verified-account foundation; see [SHARING_IMPLEMENTATION_PLAN.md](SHARING_IMPLEMENTATION_PLAN.md). The configured target's approved two-account legacy backfill is complete; the original plan below remains historical.

Approved scope: 11 October 2026. Implement this foundation before article sharing.

## Scope

- Resend account emails from `LiveDocs <no-reply@livedocs.maazimran.dev>`.
- Mandatory account email verification with a six-digit OTP, including a dedicated `/verify-email` page, resend controls, expiry and attempt limits.
- Registration creates an unverified account without issuing a session. OTP verification signs the account in (revised 15 October 2026; originally it returned to password login).
- Login with a correct password on an unverified account requests a fresh code and routes to verification. Verification has no standalone entry point. Protected pages/APIs also reject old unverified sessions.
- `/forgot-password` requests a one-time reset link; `/reset-password` accepts and confirms a new password, then signs out old sessions.
- Preserve the existing Argon2id policy, auth-page visual system, safe workspace return paths, ownership and article persistence.

This replaces the sharing plan's proposed invitation-specific verification. Future sharing will use the account's verified email and existing account identity. No per-invitation email challenge or separate email-proof schema is needed.

## Implementation

1. Read Noom's auth configuration, email sender/templates, verification form and reset forms for reference. Adapt its OTP/reset-link model to LiveDocs' same-origin Next.js architecture.
2. Use the pinned Better Auth 1.7.7 email-otp server/client plugin. Enable only verification OTPs; disable unused passwordless login, OTP reset, email-change and precheck flows on the server.
3. Inject the runtime mail sender into the existing pure auth-config factory. Keep Resend/configuration server-only and lazy. Blank mail configuration prevents email-dependent requests before credentials are created, without printing configuration values.
4. Reserve shared email budgets before signup/OTP rotation/reset-token creation. Reuse the existing rate_limit table under an application-owned namespace; no additional tables or migrations.
5. Send HTML/plain-text emails with stable HMAC idempotency keys, masked provider failures, and a serverless background-task handler. Email-request success means requested, not delivered. No OTP/password/token logging.
6. Build the three auth pages using existing tokens and a shadcn input-otp composition; carry only email and cooldown state in optional session storage. Never store passwords, OTPs or reset tokens there.
7. Maintain safe reset callback origins/paths, hashed OTP storage, token expiry, read-only failure states, reset confirmation and session revocation.
8. Update documentation and parent sharing plan/handoff. Keep sharing, grants, public article routes, inbox, realtime and deployment deferred.

## Policies

- OTP: six digits, five-minute lifetime, five attempts, rotated on resend, hashed at rest.
- Email budget: one request per recipient/type/minute and three per recipient/type/hour; global 80 requests per UTC day and 2,400 per UTC calendar month. Requests for unknown emails also reserve budget to keep behavior consistent. Other projects on the same Resend account consume provider limits separately.
- Reset: Better Auth's database token, 30-minute lifetime, current password requirements, one use; invalidate other outstanding reset tokens after success and revoke sessions. Extra-token cleanup errors are logged safely without interrupting Better Auth's session-revocation step.
- Verification creates a session only for the account whose code was just proven (`autoSignInAfterVerification`), after activating pending invitations. Signup/login retain account-enumeration protections from required verification and generic recovery wording.

## Validation status and next handoff

Validation was authorized after Resend setup on 12 October 2026 and completed: 79 passing tests across nine files, lint, TypeScript, build, Neon readiness and live disposable-inbox/browser checks. The paragraphs below record the earlier implementation-only session and are historical; its testing prohibition no longer applies.

Future permissions rollout must include the user-requested one-time backfill marking only pre-implementation accounts verified, with a reviewed ID manifest and fixed cutoff. It remains planned, not applied. Sharing remains the next separately authorized implementation slice.

The user explicitly deferred testing until they configure Resend. No unit/integration tests, lint, typecheck, build, browser QA, live emails, database readiness checks, schema generation, migration or deployment are part of this implementation session. Source was inspected and formatted only.

After configuration, update the auth integration fixtures/assertions for mandatory verification and the injected mail sender, then validate signup/OTP/resend/expiry/attempt exhaustion, legacy unverified sessions, recovery and session revocation, unauthorized alternative auth endpoints, budget concurrency, safe callbacks, all existing article/account flows, and 1440/390/320px layouts. The old signup-immediately-logs-in assertions describe superseded behavior and must be revised before rerunning the suite.

See `EMAIL_SETUP.md` for the private environment and domain setup steps.
