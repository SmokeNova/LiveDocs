# LiveDocs

<!-- impeccable:product-schema 1 -->

## Platform

Web, built with Next.js App Router and deployed to Vercel.

## Users and purpose

LiveDocs is a portfolio demonstration of people writing articles together. The core experience is a rich-text document with named collaborator cursors, selections and presence.

## Capabilities and constraints

Neon Postgres, Drizzle, Better Auth and Argon2id provide accounts and persisted preferences. Private articles have UUID identities, authenticated CRUD, server pagination/search/sorting, and revisioned Tiptap document saving. Insights describe the actual document. The editor and settings refine the established visual system. Resend account emails, signup verification by OTP and password recovery are implemented and validated. A one-time verification backfill for pre-implementation accounts is planned before permissions rollout. Sharing, realtime, publishing, imports and OAuth remain deferred; comments are removed from this scope.

## Brand commitments

Preserve the existing charcoal and Signal Yellow identity, Inter typography and restrained workspace controls. The visual authority is `../DESIGN.md` and the tokens in `src/app/globals.css`.

## Evidence

The user confirmed this direction on 3 October 2026. `../SESSION_HANDOFF.md` records the preceding session; the older implementation plans describe a broader, partly superseded roadmap.
