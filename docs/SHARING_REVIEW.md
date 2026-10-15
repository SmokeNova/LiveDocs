# Sharing implementation and validation

> **Historical record (12 October 2026).** On 15 October the `/invitations` page, client-side claim, delivery-event retries and the verify-then-log-in step described here were replaced: invitation emails link to the article or to `/signup?invite=…`, verification signs in and activates invitations on the server, and email status is a simple sent/failed with Resend. See [SHARING_IMPLEMENTATION_PLAN.md](SHARING_IMPLEMENTATION_PLAN.md) for the current contract.

Validated on 12 October 2026 on `feat/auth-email-verification-recovery`, continuing [PR #5](https://github.com/SmokeNova/LiveDocs/pull/5). The user authorized the full sharing plan, controlled disposable-inbox testing, the configured Neon migration and the exact two-account legacy manifest.

## Implemented behavior

Owners invite normalized email addresses as Viewer or Editor, change roles, revoke access, and retry/reissue invitation emails. Verified existing recipients receive immediate access; other recipients claim pending invitations through their verified account identity. Pending invitations expire after seven days; active grants do not expire. Public reading and Viewer TXT downloads are separate owner-controlled policies. Shared/All/Mine results and search/counts reflect current grants; public links alone do not add articles to private lists.

The public page exposes saved content, title, owner display name, timestamps and permitted download capability. It uses a separate read-only transport, generic metadata and noindex/nofollow. Viewer reading retains the familiar prose, outline and Insights without write controls. Disabled task checkboxes cannot mutate the reader. Permission refresh pauses Editor saves on downgrade/revocation; dirty local drafts remain available for recovery. Simultaneous Owner/Editor saves retain revision conflicts. There is no realtime synchronization.

Invitation delivery records persist the exact payload, recipient, generation, acceptance/error state and retry lease. Provider acceptance is distinguished from inbox delivery. Retries use the same event within the bounded idempotency window; reissue warns that an earlier unknown outcome may produce another copy. Obsolete generations cannot be resent. Notifications persist and mark read, and opening one rechecks current access. There is no automatic retry worker.

## Automated verification

- `pnpm test`: **103 tests across 11 files passed**, including nineteen migration-backed sharing integration tests and permission-loss save-queue coverage.
- ESLint with `--max-warnings=0`, TypeScript (also checked during build), production `pnpm build`, and whitespace checks passed.
- `pnpm db:check`: configured Neon connection and all auth/article/sharing tables ready after migration and fixture cleanup.
- Coverage includes Owner/Editor/Viewer/public role boundaries, Origin/method/body bounds, literal search/scopes/counts, pending claim/expiry/reissue, role/revoke races, independent revisions, quotas, transactional rollback, immutable retries/concurrent delivery leases, redacted notifications, saved TXT/public projections, cascade deletion, and frozen legacy compatibility excluding newer accounts.
- A safe Better Auth logger replaces raw error details with fixed messages. A focused test verifies sensitive error details are not forwarded.

The integration suite uses embedded PostgreSQL/PGlite and recording mail senders; it requires no live Neon or Resend connection.

## Live email, browser and HTTP verification

Exactly **two Mail.tm inboxes** were created for this sharing slice, one owner and one recipient. The owner verified a real Resend OTP. A real invitation reached the recipient from `no-reply@livedocs.maazimran.dev`; the browser followed invitation → signup → real OTP → password login → claim → Open. A second invitation to that now-verified recipient activated access immediately and also reached the inbox. No additional test accounts were created for layout checks.

Verified Viewer read access, Shared listing and notifications, mark-read, denied save/delete/sharing management, Editor upgrade and a browser edit reaching Saved. Concurrent HTTP edits returned one success and one revision conflict. Downgrade with an invalid unsaved title showed local draft recovery; reopening gave Viewer reading. Revocation changed the reader to Article unavailable and private APIs returned 404. Public access continued independently while enabled. Anonymous public reading, Insights/outline, noindex/nofollow and read-only task controls were checked. Saved TXT response bytes and download headers were asserted; disabling downloads returned 403 while reading remained available.

The local draft JSON-download button was exercised, but the browser download event timed out: **actual browser file delivery for that recovery action is unverified**. This does not change the independently verified saved TXT endpoint result.

## Database operation and cleanup

Applied additive migration `0002_vengeful_rogue.sql` to the user's explicitly approved configured private Neon target. A separate one-time verification backfill used the approved IDs `oqnINTUywTTibVo7IW34UjAZszV2SoWy` and `sK1dpdAXoLkWhy5OE9NvILu9u1l2lq0a`, with frozen cutoff `2026-10-11T00:00:00Z`. First execution updated two; second updated zero. The ignored target-fingerprinted manifest and guarded preview/apply script record the operation. New signup accounts still require OTP; no blanket verification bypass exists.

Removed both test LiveDocs users, their two articles and cascaded shares, notifications, documents, sessions and delivery records; also removed their verification records. Nine pending rows with deliberately long layout-only addresses belonged only to the disposable second article and were cascaded; they never created users or sent mail. Removed both disposable inboxes and the ignored local fixture credential file. Cleanup transaction compared both legacy accounts, credentials, profiles and owned article/document records before and after and confirmed they were unchanged. Exactly two users remain, both approved legacy users verified. Conservative shared rate-limit reservations were retained.

Private `.env.local`, credentials, tokens, manifest, screenshots and temporary scripts are excluded from Git. No auth secret was regenerated.

## UI review and practical limits

Impeccable was applied to the incumbent charcoal/Signal Yellow/Inter/logo identity. Eleven valid final captures cover desktop 1440px, mobile 390px and narrow 320px sharing/public/Viewer/inbox/access-loss states. No horizontal overflow was observed; the ten-recipient dialog has bounded scrolling. The scoped detector ran once and returned `[]`. A fresh independent reviewer returned **ship**, with no material UI fixes. See [design review](SHARING_DESIGN_REVIEW.md) for the fidelity record and current surface briefs.

Live browser checks used development mode with edits paused. Intermittent Neon connection timeouts and cold compilation caused bounded failures; readiness recovered and the affected flows were repeated successfully. Earlier default Better Auth diagnostics included synthetic test-session SQL parameters during a connection timeout; the fixed safe logger suppresses those details, and fixture cleanup removed those sessions.

The production build passed, but automatic approval review rejected launching the local production server with “blocked by policy.” Production-runtime validation was therefore not completed. No manual deployment or merge was performed. No independent screen-reader run or automated browser runner was added. Realtime rooms/presence/CRDT storage remain the later slice; preserve HTTP revision protection until the planned single-writer JSON-to-CRDT transition.

Setup and contracts: [sharing setup](SHARING_SETUP.md), [implementation plan](SHARING_IMPLEMENTATION_PLAN.md), [account-email validation](EMAIL_REVIEW.md).
