# Account email validation

> **Historical record (12 October 2026).** On 15 October the `/invitations` page, client-side claim, delivery-event retries and the verify-then-log-in step described here were replaced: invitation emails link to the article or to `/signup?invite=…`, verification signs in and activates invitations on the server, and email status is a simple sent/failed with Resend. See [SHARING_IMPLEMENTATION_PLAN.md](SHARING_IMPLEMENTATION_PLAN.md) for the current contract.

Verified 12 October 2026 (Asia/Karachi) on `feat/auth-email-verification-recovery`, based on main `af856ea`. This feature is delivered through a pull request to main; see the parent session handoff for the current PR and commit. No deployment, merge, sharing implementation or migration was performed.

## Automated evidence

- 79 passing Vitest tests across nine files, including unit tests and PostgreSQL integration tests using PGlite and committed migrations.
- Existing article CRUD, owner isolation, save sequencing, document validation, settings and class-merging coverage remains passing.
- Auth fixtures now inject a recording mail sender: no real provider/email credentials are needed for automated tests.
- Signup creates an unverified account with an Argon2id password and hashed OTP, and issues no session. Duplicate signup uses a generic successful response. Verification does not auto-sign-in.
- Added OTP expiry, rotation, replay, cross-email binding, five-attempt exhaustion across IPs, unknown recipients, alternative-endpoint denial, safe reset callbacks, reset-token expiry/reuse, password policy, old-reset-link invalidation and session-revocation tests.
- Added shared database email-budget tests for concurrency, cooldown/hour windows, daily/monthly ceilings, rollback of failed reservations and retention that preserves native Better Auth limiter rows.
- Added protected-session tests: valid but unverified legacy sessions are denied by API/session guards and directed to verification by pages; verified sessions preserve account identity, and anonymous/forged/expired sessions are denied.
- Added unit tests for mail configuration, safe template escaping, reset-password confirmation and malformed browser-storage state.
- ESLint, TypeScript and optimized production build pass. The read-only configured Neon readiness check passes. No schema change is needed for the email plugin.

## Live provider and browser evidence

Used two disposable [Mail.tm](https://mail.tm) inboxes, as explicitly authorized. Both real verification emails and the recovery email arrived from `no-reply@livedocs.maazimran.dev`. No Noom/user mailbox credentials were copied or used.

- Browser signup, verification-code entry, invalid-code feedback, resend/cooldown, verified-login navigation, email prefill, password login and sign-out were exercised.
- Before verification, login returned 403 `EMAIL_NOT_VERIFIED`; articles/settings/detail pages redirected to login, and list/detail APIs returned 401. Signup had issued no session.
- A fresh stable browser flow completed verification and login. Replaying that browser-consumed OTP returned 400 `INVALID_OTP`.
- Verified HTTP access returned 200; a single temporary article was created with 201 to check that writing remained available and survived recovery.
- The login Forgot password link reached the recovery form. Invalid email produced focused feedback; a real request reached the generic Check your inbox state and delivered a reset link for the correct application origin.
- The delivered reset link opened the reset form and removed the token from the visible URL after mounting. Password recovery was submitted through the HTTP API for the disposable test account; its new password succeeded, old password returned 401, used-token replay returned 400, and the test article remained accessible. The live DB audit confirmed zero sessions predating the password change.
- Reopening the used email link displayed Request a new reset link and the working recovery destination. Reset-form rendering and used-link recovery were inspected in the browser; the final credential-changing submission was verified at the HTTP boundary rather than claimed as a browser submission.
- The two temporary LiveDocs accounts and their temporary article were removed through identity-guarded, exact ID/email SQL cleanup. Verification rows for those fixtures and a temporary reset-navigation file were removed. No legacy or other user's account/article was changed. Disposable-provider inboxes were used only for this test; no mailbox credentials are retained in the repo.

## Fixes found through validation

1. The OTP plugin did not reject a foreign Origin by itself. Added an exact-origin guard for HTTP auth POST requests; the cross-origin regression now passes.
2. A cold, unhydrated form could fall back to a native GET submission. All credential forms now declare POST and their submit actions remain disabled until React is ready. No actual user password was involved; the observed fallback used the synthetic test passphrase.
3. Replaced synchronous effect-based browser-storage restoration with hydration-safe external-store subscriptions. Lint passes without suppressions.
4. Improved long-email wrapping on verification by giving the email its own quieter line, clarified attempt-exhaustion feedback, and retained the code step while successful verification navigates to login.
5. Added the explicit loopback host to Next's development-origin allowlist so isolated testing on `127.0.0.1` can load its client resources. Auth trusted origins remain exact; this is not a general CORS allowance.

## UI inspection

Preserved the supplied logo, charcoal/Signal Yellow tokens, narrow auth forms, 48px controls and Inter typography. Verified representative loaded/error/confirmation/reset/used-link states at desktop 1440×1000, mobile 390×844 and narrow 320×844. Phone DOM width checks reported no horizontal overflow. Keyboard/code entry and error focus were exercised; reduced-motion styling remains respected.

Impeccable polish/craft guidance was applied, and the mechanical detector ran once over auth components and OTP primitive with result `[]`. Screenshots are local ignored artifacts in `.impeccable/review/email-20261012/`. No separate independent-review verdict is claimed.

## Practical limits and next step

The production build passed, but automatic command approval rejected the local production-server launch with only “blocked by policy.” Browser verification used a local development server with edits paused. Cold compilation caused bounded browser navigation timeouts; loaded routes and final states were subsequently observed. A development reload interrupted an earlier OTP flow while source refinements were in progress; a fresh account was used to repeat the stable flow. One long HTTP test cell timed out; its completed recovery effects were independently rechecked using new-password login, token replay, article preservation and the live session audit.

The final local server uses port 3001 with a process-local `BETTER_AUTH_URL=http://127.0.0.1:3001`. The environment file's canonical origin and the user's other service were preserved. Separate host cookies kept the existing localhost browser identity apart from test accounts. Viewport override is reset at completion.

Legacy-account automatic verification is now a **planned** one-time DB backfill in the parent sharing plan, using a frozen rollout cutoff and reviewed legacy-ID manifest. It has not been executed, and newer accounts must remain unverified until OTP verification. Sharing/grants, public viewing/downloads, inbox and realtime remain deferred.
