# Article sharing and public reading

Authorized on 12 October 2026 as an extension of open PR #5 and revised on 15 October 2026 after
review: invitations now follow the recipient's real journey (sign up or open the article) instead of
a separate invitation page, activation happens on the server during email verification, and
invitation email delivery is a simple sent/failed status with a manual resend. This document
describes the implemented contract.

## Permission model

Ownership is immutable. Owners manage grants, public visibility, viewer downloads and deletion. Email Editors change title and body through the existing serialized HTTP writer. Email Viewers read and inspect Insights; downloads require the owner’s flag. Anonymous visitors use `/view/<uuid>` and receive a read-only public projection only while visibility is enabled. Public visibility contributes no membership to private lists/search.

Services resolve permissions from a current database session and the article’s owner/active account grant. Public transports explicitly resolve public Viewer access. Every write locks the article before rechecking permission, so a save ordered after revocation fails. Workspace detail and public detail use consistent read snapshots. Public routes never accept mutations or disclose grants, owner email/ID, account preferences, or internal revisions.

Content revision and sharing revision are independent. Owner sharing mutations require the expected sharing revision and return 409 on stale settings. Concurrent document writers still produce one success and one 409; this slice supplies no live merging or CRDT writer.

## Invitation journey

| Recipient                    | Email link                    | What happens                                                                                                                                |
| ---------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Verified LiveDocs account    | `/articles/<article-uuid>`    | Access is active immediately. Signed-out recipients log in and land on the article.                                                         |
| No account                   | `/signup?invite=<share-uuid>` | Signup shows who shared what, prefills the invited email, sends the OTP, and verification signs them in straight into the article.          |
| Account exists, not verified | `/signup?invite=<share-uuid>` | Signup redirects to login. A correct password starts verification (a fresh code), and verification signs them in straight into the article. |

The share UUID only selects context for the signup/login pages (inviter name, title, role, invited
email). It never grants access. Revoked or expired invitations show the ordinary signup page.
Logging in with another account shows "You don’t have access to this article" with the signed-in
email and Back to articles; the screen re-checks and opens the article by itself if it's shared.

Pending invitations activate inside Better Auth's `afterEmailVerification` hook, in the same request
that verifies the code and before its session is issued. The claim locks article rows in UUID order,
re-checks expiry and the verified identity, binds the immutable user ID and deduplicates the inbox
notification. A failure there is logged and never blocks verification; the owner can resend.

Owners change roles, remove grants and resend invitations. Inviting an address that already has
access just changes its role. Active role changes create inbox notifications; pending role changes
update the requested role. Active grants never expire; pending invitations expire after seven days.
Resending an expired invitation renews it for another seven days, and resending re-checks whether
the recipient has verified in the meantime (activating them immediately if so).

## Email and inbox

Invitation email reuses the LiveDocs email shell and the shared Resend SDK sender. The provider budget
is reserved inside the invite transaction, so a rejected email rolls back access; the email itself is
sent after commit, outside article locks, with an idempotency key per share generation. The share
stores `email_status` (`sent` = accepted by Resend, not inbox delivery; `failed`) and `emailed_at`. A
provider outage never removes committed access; the dialog shows "Email didn’t send" with Resend.
Resend has a one-minute cooldown per share.

Caps: ten active/unexpired pending recipients per article, twenty invitation messages per owner/UTC
day, recipient cooldown/hour limits, and shared auth/invitation budgets of eighty/UTC day and
2,400/UTC month. Authenticated sharing and inbox operations also have database-backed per-account/route
limits.

The inbox has bounded unread counts and twenty-row pages, derived in one query from current access.
Revoked articles show as unavailable and can be dismissed. Opening rechecks access. Polling runs every
thirty seconds while visible; caches remain isolated by account.

## Editor and public reader

Owner Share appears in the editor and row menu. Opening it preserves the draft. Inviting, resending, enabling public viewing and copying a link flush the editable draft first. Removing access and disabling visibility/downloads bypass that flush. Role choice, Remove access and General access (Restricted / Anyone with the link) use the shared `Select` primitive.

Viewer/public reading has a static title, read-only Tiptap body, disabled task checkboxes, safe clickable links and real Insights/outline navigation. It needs no account preferences, save queue, update callback, toolbar or draft writes. Owner attribution uses the actual owner’s display name. Permission refresh never replaces an editable draft. Access loss blocks subsequent queued saves, removes inaccessible query content and retains only already-local text for recovery.

Public reading and downloads use dynamic/no-store responses and noindex/nofollow metadata. TXT exports contain saved title and document text, with safe attachment filenames. Permission is checked at download time. Disabling downloads cannot prevent copying content already supplied to a reader. Disabling/re-enabling public viewing reuses the same UUID URL.

## Storage and rollout

Migration `0002_vengeful_rogue.sql` adds private-by-default article policy, normalized email grants
and notifications. Migration `0003_simplify_invitation_email.sql` replaces the earlier delivery-event
table with the two email columns on `article_shares`, carrying over each share's latest outcome. Both
are applied to the configured Neon target; other environments must run `pnpm db:migrate` first.

The user approved the configured Neon target and an immutable private manifest of exactly two legacy accounts, cutoff `2026-10-11T00:00:00Z`. A separate transactional operation marked only those IDs verified; repeat application affected zero rows. New accounts continue to require OTP. The private manifest is excluded from Git.

See [sharing setup](SHARING_SETUP.md). Realtime, comments, uploads, general publishing/SEO, ownership transfer and other export formats remain separate work.
