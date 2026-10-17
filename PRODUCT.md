# LiveDocs

<!-- impeccable:product-schema 1 -->

## Platform

Web, built with Next.js App Router and deployed to Vercel.

## Users and purpose

LiveDocs is a portfolio demonstration of people writing and sharing articles. The current experience combines realtime rich-text writing with named carets and presence, private Viewer/Editor access and a public read-only article link.

## Capabilities and constraints

Neon Postgres, Drizzle, Better Auth and Argon2id provide accounts and persisted preferences. UUID articles have authenticated CRUD and server pagination/search/sorting. Article bodies are live Liveblocks/Yjs documents: Owners and Editors type together with named carets, selections and an avatar stack, while Viewers watch changes arrive read-only. The server copies the live document into a validated Postgres snapshot that lists, search, public reading and downloads use; titles are saved over HTTP and announced to the room.

Owners invite one email address at a time as Viewer or Editor, change roles, revoke access and resend invitations. Existing verified recipients receive access immediately and an email linking straight to the article; anyone else gets a seven-day invitation linking to signup, and verifying that email signs them in and opens the article. A persisted notification inbox reflects current access and supports mark-read. Resend account emails, signup verification by OTP (which signs the account in) and password recovery are implemented; verification appears only after signup or a correct password on an unverified account. The approved configured database's two legacy accounts have completed the one-time verification update; other targets require their own reviewed manifest.

Owners can enable a separate anonymous read-only `/view/<uuid>` route and saved TXT downloads. Public reading exposes saved prose, owner display name and Insights; it adds no private membership. Viewer/public downloads depend on the owner's flag and recheck permission. Losing access closes the live room. General publishing/SEO, imports, uploads, OAuth and ownership transfer remain deferred; comments and synthetic collaborators remain removed.

## Brand commitments

Preserve the existing charcoal and Signal Yellow identity, Inter typography and restrained workspace controls. The visual authority is `../DESIGN.md` and the tokens in `src/app/globals.css`.

## Evidence

The user confirmed the visual direction on 3 October 2026 and authorized sharing on 12 October 2026. The current sharing contract and setup are in `docs/SHARING_IMPLEMENTATION_PLAN.md` and `docs/SHARING_SETUP.md`; `docs/SHARING_DESIGN_REVIEW.md` records the final UI evidence and its limits. `../SESSION_HANDOFF.md` records the session handoff; the older implementation plans describe a broader, partly superseded roadmap. The preserved `../DESIGN.md` and `.impeccable/design.json` contain stale product-capability prose; use this file and current surface briefs for capability truth while retaining their visual authority.
