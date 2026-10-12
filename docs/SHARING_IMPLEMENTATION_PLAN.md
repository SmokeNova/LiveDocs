# Article sharing and public reading

Authorized on 12 October 2026 as an extension of open PR #5. The parent session handoff and sharing proposal supplied the product decisions. This document describes the implemented contract.

## Permission model

Ownership is immutable. Owners manage grants, public visibility, viewer downloads and deletion. Email Editors change title and body through the existing serialized HTTP writer. Email Viewers read and inspect Insights; downloads require the owner’s flag. Anonymous visitors use `/view/<uuid>` and receive a read-only public projection only while visibility is enabled. Public visibility contributes no membership to private lists/search.

Services resolve permissions from a current database session and the article’s owner/active account grant. Public transports explicitly resolve public Viewer access. Every write locks the article before rechecking permission, so a save ordered after revocation fails. Workspace detail and public detail use consistent read snapshots. Public routes never accept mutations or disclose grants, owner email/ID, account preferences, or internal revisions.

Content revision and sharing revision are independent. Owner sharing mutations require the expected sharing revision and return 409 on stale settings. Concurrent document writers still produce one success and one 409; this slice supplies no live merging or CRDT writer.

## Storage and invitation lifecycle

Migration `0002_vengeful_rogue.sql` adds private-by-default article policy, normalized email grants, durable notifications and delivery records. Existing documents, ownership and content revisions remain intact. Article and recipient deletion cascade access records.

An invitation to an existing verified account activates immediately. Missing/unverified accounts remain pending for seven days. Registration alone grants nothing. A verified authenticated POST claim operation matches the current account’s normalized email, locks article IDs in order, rechecks eligibility, binds the immutable recipient ID, and deduplicates its notification. Workspace entry and the invitation page claim eligible grants; manual inbox refresh can claim another bounded batch. Case-duplicate identities are never guessed.

`/invitations/<share-uuid>` is a navigation pointer. Signed-out users choose login/signup; the narrow return-path allowlist preserves this destination through OTP verification and login. Wrong accounts and expired/revoked invitations receive generic recovery states without the invited address or private article. Anonymous GET does not activate a grant.

Owners change roles, remove grants and resend/reissue invitations. Active role changes create inbox notifications; pending role changes update the requested role. Revocation/role changes advance invitation generation so old unsent delivery events cannot be retried. Active grants do not expire. Explicit reissue extends pending expiry, creates a new immutable event, and preserves the navigation URL.

## Email and inbox

Invitation email reuses the established LiveDocs email shell and server-only Resend configuration. Payload and event key are persisted before a bounded, awaited send outside article locks. Provider acceptance, failure, unknown outcome and queued state stay distinct from saved access. A mail outage does not remove an already committed grant.

Delivery attempts use a persisted 30-second lease, the exact immutable payload and provider idempotency key, a 60-second retry cooldown, and at most three attempts. Retries stop after 23 hours, leaving a margin within [Resend’s 24-hour idempotency window](https://resend.com/docs/dashboard/emails/idempotency-keys). Beyond that window or the attempt limit, the owner explicitly reissues; unknown outcomes warn that another copy may arrive. Revoked/deleted/obsolete events are not sent. There is no autonomous scheduler or webhook delivery confirmation.

Caps: ten active/unexpired pending recipients per article, twenty invitation/reissue messages per owner/UTC day, recipient invitation cooldown/hour limits, and shared auth/invitation budgets of eighty/UTC day and 2,400/UTC month. Reservations and uncertain sends count conservatively. Authenticated sharing/claim/inbox operations also have database-backed per-account/route limits. Provider allowances consumed by other applications remain external to these app caps.

The inbox has bounded unread counts and twenty-row pages. It derives titles/roles from current access, displays unavailable after revocation, supports idempotent mark-read, and rechecks access before opening an article. Polling runs every thirty seconds while visible; caches remain isolated by account.

## Editor and public reader

Owner Share appears in the editor and row menu. Opening it preserves the draft. Inviting, resending, enabling public viewing and copying a link flush the editable draft first. Removing access and disabling visibility/downloads bypass that flush. The dialog scrolls recipient rows and fits narrow phones within the incumbent charcoal/Signal Yellow system.

Viewer/public reading has a static title, read-only Tiptap body, disabled task checkboxes, safe clickable links and real Insights/outline navigation. It needs no account preferences, save queue, update callback, toolbar or draft writes. Owner attribution uses the actual owner’s display name. Permission refresh never replaces an editable draft. Access loss blocks subsequent queued saves, removes inaccessible query content and retains only already-local text for recovery.

Public reading and downloads use dynamic/no-store responses and noindex/nofollow metadata. TXT exports contain saved title and document text, with safe attachment filenames. Permission is checked at download time. Disabling downloads cannot prevent copying content already supplied to a reader. Disabling/re-enabling public viewing reuses the same UUID URL.

## Legacy compatibility and rollout

The user approved the configured Neon target and an immutable private manifest of exactly two accounts from 3 October, with cutoff `2026-10-11T00:00:00Z`. A separate transactional operation marked only eligible manifest IDs verified; repeat application affected zero rows. New accounts continue to require OTP. Target fingerprinting and a timezone-explicit cutoff comparison prevent accidental application elsewhere. The private manifest is deliberately excluded from Git.

Apply schema migrations explicitly with `pnpm db:migrate`; startup/build never migrate. See [sharing setup](SHARING_SETUP.md), [validation](SHARING_REVIEW.md) and the parent handoff for applied target/delivery state. Realtime, comments, uploads, general publishing/SEO, ownership transfer and other export formats remain separate work.
