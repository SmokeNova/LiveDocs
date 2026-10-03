# Authentication PR review

Reviewed PR #3 (`feat/auth-and-neon-foundation`) on 3 October 2026. The review covers
the initial auth/database/account slice, including configuration, route handlers,
session guards, password hashing, profile mutations, forms and migrations. Existing
editor work carried by the PR remains outside the requested design refinement.

## Findings fixed

1. **P2 — API/form email-length mismatch.** The signup API accepted syntactically
   valid addresses longer than 254 characters; the login form prevented entering
   them. A regression test reproduced registration returning 200 for an address
   that could not be used through the UI. Shared email validation now normalizes
   whitespace and enforces the same limit before signup and login database work.
   The regression returns 400 and confirms no account was created.
2. **P2 — inaccessible and unhelpful client validation.** All schema failures used
   a generic banner, with no field-invalid attributes or focus on the problem.
   Forms now show specific field messages, associate them with inputs, mark invalid
   controls and focus the first invalid field. Input values survive failure. Server
   errors retain an announced, focusable alert with an icon and recovery guidance.
3. **P2 — mobile input zoom.** Auth inputs used 14px text, which can trigger Safari
   zoom when focused. Auth now uses 16px input text and 48px controls; shared default
   controls retain their existing dimensions.
4. **P2 — submission/navigation race.** The form unlocked immediately after success
   while route navigation was still pending. It now remains locked until navigation
   completes, and switching auth routes is disabled during a request. Failed requests
   unlock the form for retry.

## Verification

- 27 tests pass against embedded PostgreSQL and the committed migrations. Existing
  tests cover hashes, random salts, persisted/forged sessions, invalid credentials,
  CSRF/origin checks, logout revocation, account isolation and action authorization.
- Added API email-length and normalization checks, password-boundary checks,
  concurrent login rate limiting, HTTPS Secure/host-only cookies and expired sessions.
- Lint, TypeScript and production build pass. The explicit migration/readiness
  commands passed against an isolated in-memory PostgreSQL wire-protocol fixture.
- Desktop, mobile and 320px auth layouts, field focus/errors, password visibility,
  alternate-route navigation and image loading were checked in the existing preview.
  Measured auth text contrast passes WCAG AA; details are in AUTH_DESIGN_REVIEW.md.

No other blocking issue was identified in the reviewed auth/account slice. The
proxy remains an early redirect only; database session guards authorize protected
pages and account mutations. Verification, recovery, OAuth and article/realtime
persistence remain the previously agreed deferred scope.

## Limits

A separate production test preview with environment overrides was rejected by
automatic approval review with only “blocked by policy.” Browser checks therefore
used the existing preview for layout and client behavior. Server alert rendering,
pending transitions and reduced-motion behavior were inspected in source; backend
auth behavior was tested in isolation. No Neon migration, deployment or remote test
account was created by this review.
