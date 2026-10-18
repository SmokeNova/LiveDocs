# Sharing setup and operation

Use Node 24, pnpm, the existing Neon database URLs, Better Auth secret/origin, and validated Resend setup in [EMAIL_SETUP.md](EMAIL_SETUP.md). Sharing reuses `RESEND_API_KEY` and `AUTH_EMAIL_FROM`; no new secrets, public environment variables, worker, Redis or webhook are required. Use the application origin for `BETTER_AUTH_URL`, and disable link/open tracking for account/invitation emails in Resend.

Run `pnpm db:migrate` and `pnpm db:check` against the intended approved target. Migrations `0002_vengeful_rogue.sql` and `0003_simplify_invitation_email.sql` were applied to the configured private Neon database with the user’s explicit confirmation (12 and 15 October 2026). Other environments must apply them before running this source. Writing/public reading remain available if invitation email configuration is missing; invite/resend operations fail clearly before committing new access.

## Routes

Existing article APIs now list owned and active grants, expose role/capabilities/owner display name, allow Owner/Editor saves, and keep deletion owner-only. All/Mine/Shared/search/counts/pagination preserve the existing URL contract and owner creation quota.

Deleting an account removes every share row that names the person on other people's articles (active access, pending invitations to their address and access that already ended), advances those articles' sharing revision and narrows live rooms first, like a revoke. See section 5 of [AUTH_SETUP.md](AUTH_SETUP.md).

| Path                                           | Methods and behavior                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| `/api/articles/:uuid/sharing`                  | Owner GET/PATCH policy; PATCH carries `revision` and public/download flags      |
| `/api/articles/:uuid/shares`                   | Owner POST `{revision,email,role}`; one Viewer/Editor address                   |
| `/api/articles/:uuid/shares/:shareUuid`        | Owner PATCH `{revision,role}` or DELETE `{revision}`                            |
| `/api/articles/:uuid/shares/:shareUuid/resend` | Owner POST `{revision}`; resend (renews an expired invitation)                  |
| `/api/articles/:uuid/access`                   | Authenticated GET minimal capabilities                                          |
| `/api/articles/:uuid/download`                 | Authenticated GET saved TXT; permission checked                                 |
| `/api/notifications`                           | Current verified account GET `?page=1` (twenty rows/page); PATCH marks all read |
| `/api/notifications/:uuid`                     | Current account PATCH mark-read                                                 |
| `/api/public/articles/:uuid`                   | Anonymous GET approved public projection                                        |
| `/api/public/articles/:uuid/download`          | Anonymous GET permitted public TXT                                              |
| `/view/:uuid`                                  | Anonymous read-only article/Insights, noindex/nofollow                          |

Mutations require the exact configured Origin, reject cross-site fetches and use strict input schemas. Sharing JSON bodies are capped at 8 KiB; existing document requests retain their established bounds. Responses are non-cacheable. Missing/inaccessible private articles return indistinguishable 404; denied operations on accessible articles return 403; stale revisions return 409.

## Invitation email and limits

Verified accounts are emailed a direct article link; everyone else is emailed `/signup?invite=…`. Pending invitations activate during email verification (Better Auth `afterEmailVerification`), and verification signs the recipient in, so they land on the article without another login. See the [implementation contract](SHARING_IMPLEMENTATION_PLAN.md) for the full journey.

Each share stores `email_status` (`sent` means Resend accepted it, not inbox delivery; `failed`) and `emailed_at`. Email is sent after the access change commits, so a provider outage never removes access; the share dialog shows a failed email with a Resend action (one-minute cooldown per share). There is no retry scheduler or delivery webhook.

Nine active or unexpired pending recipients/article (`MAX_RECIPIENTS`), so ten people with the owner; the share dialog shows "N of 10 people", and at the limit the invite field and Renew are disabled with an explanation; twenty invitation messages/owner/UTC day. Invitation recipients also share one-minute/three-per-hour request caps. Auth and invitations share eighty provider-message reservations/UTC day and 2,400/UTC calendar month. Other applications on the Resend account use its external allowance independently. HTTP sharing/inbox operations have sixty requests/account/route/minute limits.

## One-time legacy verification

This is operational compatibility, not a signup bypass and not a blanket schema backfill. The approved configured target’s two legacy accounts have already been updated. Do not generate a fresh cutoff from execution time or repeat the backfill against another target without reviewing that target’s manifest.

For an independently approved target, keep a private JSON manifest containing `target` (SHA-256 of the migration URL hostname + pathname), frozen UTC `cutoff`, and reviewed `ids`. Preview before apply:

```powershell
pnpm exec tsx scripts/legacy-verification.ts preview <private-manifest.json>
pnpm exec tsx scripts/legacy-verification.ts apply <private-manifest.json>
```

The script refuses a different target fingerprint. The update affects only unverified listed IDs created before the frozen cutoff, in one transaction. It preserves passwords, sessions, profile preferences and documents. Keep the manifest/credentials out of Git; the configured target’s record is local in the ignored sharing review directory.

See the [implementation contract](SHARING_IMPLEMENTATION_PLAN.md). Shared editing is realtime; room permissions are copied from these grants and narrowed immediately on revoke or downgrade. See [realtime setup](REALTIME_SETUP.md).
