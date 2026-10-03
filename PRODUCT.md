# LiveDocs

<!-- impeccable:product-schema 1 -->

## Platform

Web, built with Next.js App Router and deployed to Vercel.

## Users and purpose

LiveDocs is a portfolio demonstration of people writing articles together. The core experience is a rich-text document with named collaborator cursors, selections and presence.

## Capabilities and constraints

The current implementation slice adds Neon Postgres, Drizzle, email/password authentication and persisted account data. Better Auth and Argon2id follow the sibling Noom application. Email verification, password recovery, OAuth and realtime integration are deferred. Article content and sharing remain explicitly demo data until their persistence slice.

## Brand commitments

Preserve the existing charcoal and Signal Yellow identity, Inter typography and restrained workspace controls. The visual authority is `../DESIGN.md` and the tokens in `src/app/globals.css`.

## Evidence

The user confirmed this direction on 3 October 2026. `../SESSION_HANDOFF.md` records the preceding session; the older implementation plans describe a broader, partly superseded roadmap.
