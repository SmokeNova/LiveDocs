# Sharing setup and operation

Use Node 24, pnpm, the existing Neon database URLs, Better Auth secret/origin, and validated Resend setup in [EMAIL_SETUP.md](EMAIL_SETUP.md). Sharing reuses `RESEND_API_KEY` and `AUTH_EMAIL_FROM`; no new secrets, public environment variables, worker, Redis or webhook are required. Use the application origin for `BETTER_AUTH_URL`, and disable link/open tracking for account/invitation emails in Resend.

Run `pnpm db:migrate` and `pnpm db:check` against the intended approved target. Migration `0002_vengeful_rogue.sql` is additive. It was applied to the configured private Neon database with the user’s explicit confirmation on 12 October 2026. Other environments must apply it before running this source. Writing/public reading remain available if invitation email configuration is missing; invite/reissue operations fail clearly before committing new access.

## Routes

Existing article APIs now list owned and active grants, expose role/capabilities/owner display name, allow Owner/Editor saves, and keep deletion owner-only. All/Mine/Shared/search/counts/pagination preserve the existing URL contract and owner creation quota.

| Path                                           | Methods and behavior                                                       |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| `/api/articles/:uuid/sharing`                  | Owner GET/PATCH policy; PATCH carries `revision` and public/download flags |
| `/api/articles/:uuid/shares`                   | Owner POST `{revision,email,role}`; one Viewer/Editor address              |
| `/api/articles/:uuid/shares/:shareUuid`        | Owner PATCH `{revision,role}` or DELETE `{revision}`                       |
| `/api/articles/:uuid/shares/:shareUuid/resend` | Owner POST `{revision}`; retry current event or explicit reissue           |
| `/api/articles/:uuid/access`                   | Authenticated GET minimal capabilities                                     |
| `/api/articles/:uuid/download`                 | Authenticated GET saved TXT; permission checked                            |
| `/api/invitations`                             | Verified account GET eligible pending pointers; no article content         |
| `/api/invitations/claim`                       | Verified account POST idempotent activation                                |
| `/api/invitations/:shareUuid`                  | Verified account GET its invitation status                                 |
| `/api/notifications`                           | Current verified account GET `?page=1`, twenty rows/page                   |
| `/api/notifications/:uuid`                     | Current account PATCH mark-read                                            |
| `/api/public/articles/:uuid`                   | Anonymous GET approved public projection                                   |
| `/api/public/articles/:uuid/download`          | Anonymous GET permitted public TXT                                         |
| `/view/:uuid`                                  | Anonymous read-only article/Insights, noindex/nofollow                     |
| `/invitations/:shareUuid`                      | Generic entry, login/signup return path, verified claim and Open           |

Mutations require the exact configured Origin, reject cross-site fetches and use strict input schemas. Sharing JSON bodies are capped at 8 KiB; existing document requests retain their established bounds. Responses are non-cacheable. Missing/inaccessible private articles return indistinguishable 404; denied operations on accessible articles return 403; stale revisions return 409.

## Email state and limits

“Email sent for delivery” means Resend accepted the request, not inbox delivery. Queued/failed/unknown messages remain visible and can be retried. A saved invitation survives a provider timeout or outage. Retrying the same event is bounded to three attempts, one minute apart, within 23 hours of the first attempt. Reissue creates a new event and may send another copy of an earlier unknown outcome. There is no automatic retry scheduler; owners must use the dialog’s retry/reissue control after a missed attempt.

Ten active or unexpired pending recipients/article; twenty invite/reissue messages/owner/UTC day. Invitation recipients also share one-minute/three-per-hour request caps. Auth and invitations share eighty provider-message reservations/UTC day and 2,400/UTC calendar month. Other applications on the Resend account use its external allowance independently. HTTP sharing/claim/inbox operations have sixty requests/account/route/minute limits.

## One-time legacy verification

This is operational compatibility, not a signup bypass and not a blanket schema backfill. The approved configured target’s two legacy accounts have already been updated. Do not generate a fresh cutoff from execution time or repeat the backfill against another target without reviewing that target’s manifest.

For an independently approved target, keep a private JSON manifest containing `target` (SHA-256 of the migration URL hostname + pathname), frozen UTC `cutoff`, and reviewed `ids`. Preview before apply:

```powershell
pnpm exec tsx scripts/legacy-verification.ts preview <private-manifest.json>
pnpm exec tsx scripts/legacy-verification.ts apply <private-manifest.json>
```

The script refuses a different target fingerprint. The update affects only unverified listed IDs created before the frozen cutoff, in one transaction. It preserves passwords, sessions, profile preferences and documents. Keep the manifest/credentials out of Git; the configured target’s record is local in the ignored sharing review directory.

See [implementation contract](SHARING_IMPLEMENTATION_PLAN.md) and [validation evidence](SHARING_REVIEW.md). Shared editing uses HTTP revisions; it does not synchronize simultaneous typing.
