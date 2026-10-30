# Resend, email verification and password recovery

Implemented on `feat/auth-email-verification-recovery` and validated on 12 October 2026 after the user configured Resend; the verification journey was simplified on 15 October 2026. Sharing invitations and public article access are now implemented in the same PR; see [SHARING_SETUP.md](SHARING_SETUP.md).

## Configuration

Add these server-only variables locally and to the intended hosting environment:

```dotenv
RESEND_API_KEY=
AUTH_EMAIL_FROM=no-reply@livedocs.maazimran.dev
```

Placeholders were added to `.env.example` and, where absent, ignored `.env.local`. Existing database URLs, auth secret and auth origin were preserved. Fill a Resend sending API key; never expose it through a NEXT_PUBLIC variable or commit `.env.local`. The API key from Noom was not read or copied.

1. In Resend, add the sending domain `livedocs.maazimran.dev`. The domain must be under your control; its verification is separate from any domain Noom uses.
2. Add the exact DNS records Resend displays for that domain in your DNS provider. Wait until Resend shows it as verified. Do not invent record values or overwrite unrelated Noom records.
3. Create a sending API key scoped to this domain where supported. Set `RESEND_API_KEY` and the sender above. A paid mailbox is not required just to use the verified sender address; receiving replies is a separate setup.
4. Disable open/click tracking for account-security emails in Resend. No provider webhook secret is needed for this slice.
5. Confirm `BETTER_AUTH_URL` remains the exact application origin, such as `http://localhost:3001` for that local server or your HTTPS application URL for deployment. It is the website origin, not the sending subdomain. Noom's proxy/base-path rewrite does not apply here.
6. Restart the application after changing environment values. The configured sender has now delivered real verification/recovery emails to authorized disposable test inboxes.

The sending subdomain does not need to serve the LiveDocs website. Email templates use the current application origin for the supplied logo and reset links. A localhost logo URL cannot be loaded by a remote mail client during local testing; code and reset links remain usable on the same local computer.

## Routes and flows

- `/signup`: creates an account and requests its OTP; no authenticated session yet.
- `/verify-email`: enter the six-digit code (it submits when complete) or resend it after the cooldown. A code allows five wrong tries; the fifth already answers `TOO_MANY_ATTEMPTS` ("this code no longer works, request a new one") through an `after` hook, because Better Auth itself only refuses on the try after the last allowed one. It is reachable only right after signup, or after a correct password on an unverified account; there is no on-demand verification entry, and without that context the page returns to login. Successful verification signs the account in and continues to the destination (for an invitation, the shared article). Session storage carries only the address/cooldown, not credentials.
- `/login`: includes Forgot password. A correct password on an unverified account requests a fresh code and continues to verification.
- `/forgot-password`: generic response for existing and missing accounts, without exposing whether an address exists.
- `/reset-password`: choose/confirm a 12–128 character password. The link expires after 30 minutes. Missing/invalid/expired tokens offer a new reset request; successful reset revokes previous sessions and returns to login.

Reset tokens are removed from the visible URL/history after the reset page mounts and are not put in browser storage. Refreshing that cleaned page requires reopening the email link or requesting another. Pages/APIs use no-referrer responses and account APIs are non-cacheable.

Better Auth endpoints are under `/api/auth`: verification uses `/email-otp/send-verification-otp` and `/email-otp/verify-email`; recovery uses `/request-password-reset`, the reset link callback and `/reset-password`. Default link verification, OTP sign-in, OTP reset, email-change and precheck routes are deliberately disabled server-side. No generic public email-send endpoint is exposed.

## Existing accounts and storage

Accounts with `emailVerified=false` must verify before protected access; old unverified sessions cannot bypass this through APIs/actions. With explicit user approval, the configured target's two reviewed legacy IDs were marked verified using a private target-fingerprinted manifest and the frozen cutoff `2026-10-11T00:00:00Z`. First execution affected two rows; repeat execution affected zero. Later accounts still require OTP. Credentials, preferences and articles were preserved; auth secrets were not regenerated.

OTP verification and reset links use the existing `verification` table. Application email limits use `rate_limit` with `auth-mail:` keys. Sharing stores each invitation's latest email outcome on `article_shares` (migrations `0002`/`0003`, applied to the approved configured Neon target). Better Auth still owns sessions/credentials.

Requests are limited before code rotation/token generation: one per recipient/type/minute, three per recipient/type/hour, 80 across the application per UTC day and 2,400 per UTC month. All attempts, including unknown addresses and failed delivery, count conservatively. Existing IP-based auth limits remain. Resend limits are shared with other apps on the provider account; these local caps cannot reserve Noom's provider allowance.

Emails use HTML and plain text, LiveDocs token colors, and the supplied logo. Inline email-only styles are necessary for mail-client compatibility; they introduce no app CSS files or alternate styling system.

## Delivery and verification limits

Serverless background tasks keep mail work attached to the request lifecycle. Responses say requested rather than claiming delivery. Provider/configuration failures are safely logged without recipient/token/key contents. There is no durable outbox or automatic future retry worker in this account-email slice; users can retry within the email limits. Stable provider idempotency keys cover repeated sends of the exact same email event within Resend's retention window.

Other outstanding reset links are removed after a successful password change; if that extra cleanup fails, older links may remain until their 30-minute expiry. The callback does not throw on cleanup failure, so Better Auth can still revoke sessions. A reset does not independently verify an unverified account; that user must still complete the OTP flow.

The original account-email validation passed 79 tests plus lint, TypeScript, build, read-only database readiness and live disposable-inbox/browser checks. Its fixtures were cleaned up. The subsequent sharing validation passes 103 tests and includes the approved migration/backfill, two new disposable inboxes and role/public-reader checks; see [SHARING_REVIEW.md](SHARING_REVIEW.md). No manual deployment or merge was performed. Auth logging now suppresses raw provider/SQL details and session parameters.

References: [Resend domain setup](https://resend.com/docs/dashboard/domains/introduction), [Better Auth email OTP](https://better-auth.com/docs/plugins/email-otp), [Better Auth password recovery](https://better-auth.com/docs/authentication/email-password).
