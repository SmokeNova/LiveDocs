<div align="center">
  <img src="public/brand/livedocs-logo.png" alt="LiveDocs logo" width="72" />
  <h1>LiveDocs</h1>
  <p>A realtime collaborative article editor. Write together with live cursors, share with Viewer and Editor roles, and publish a public read-only link.</p>

<a href="https://livedocs.maazimran.dev/"><strong>Live demo</strong></a> ·
<a href="#features">Features</a> ·
<a href="#tech-stack">Tech stack</a> ·
<a href="#running-locally">Run locally</a> ·
<a href="#running-the-tests">Tests</a>

[![CI](https://github.com/SmokeNova/LiveDocs/actions/workflows/ci.yml/badge.svg)](https://github.com/SmokeNova/LiveDocs/actions/workflows/ci.yml)

</div>

<br />

![The LiveDocs editor, with a second collaborator's named caret and the Insights panel](public/landing/editor-showcase.png)

## About

LiveDocs is a portfolio project I built to work through the hard parts of a collaborative editor:
realtime sync, permissions that hold up on the server, and keeping a durable copy of a document
that is constantly changing. It is a full-stack Next.js app with its own auth, database and email.

## Features

- **Realtime co-editing.** Owners and Editors type together through a Yjs CRDT document, with
  named carets, selections and an avatar stack. Viewers watch changes arrive read-only.
- **Rich text.** A Tiptap 3 editor with tables, task lists and alignment, plus image upload by
  toolbar, paste or drag-and-drop.
- **Sharing.** Invite by email as Viewer or Editor, change roles and revoke access. People without
  an account get an invitation that activates when they verify their email.
- **Public reading.** An optional anonymous read-only link, plus TXT, Markdown and HTML downloads
  the owner can turn on or off.
- **Insights.** Length, structure and a live outline that tracks the current section.
- **Accounts.** Email and password sign-up with OTP verification, password reset, profile photos
  and password-confirmed account deletion.
- **Notifications.** A persisted inbox for invitations and access changes.
- **Maintenance mode.** One Redis flag moves every open tab to a maintenance page.

## Tech stack

| Area      | Choice                                                           |
| --------- | ---------------------------------------------------------------- |
| Framework | Next.js 16 (App Router), React 19, TypeScript (strict)           |
| Editor    | Tiptap 3 and Liveblocks (Yjs)                                    |
| Styling   | Tailwind CSS v4, shadcn/ui on Base UI                            |
| Data      | Neon Postgres, Drizzle ORM, TanStack Query                       |
| Auth      | Better Auth, Argon2id, database sessions                         |
| Services  | Resend (email), Cloudinary (images), Upstash Redis               |
| Quality   | Vitest and PGlite tests, ESLint, Prettier, Husky, GitHub Actions |

## How it works

```
Browser ──(Yjs updates)──▶ Liveblocks room ◀──(server pulls snapshot)── Next.js ──▶ Postgres
   │                                                                       ▲
   └────────── HTTP: titles, sharing, search, lists ───────────────────────┘
```

The live document lives in a Liveblocks room. The server regularly copies it into a validated
Postgres snapshot, which powers article lists, search, public reading and downloads, so none of
those need a live connection. Every permission is checked on the server, and losing access closes
the live room.

## Running locally

Requires Node.js 24 and pnpm.

1. Clone the repository, install dependencies and create your environment file:

   ```bash
   git clone https://github.com/SmokeNova/LiveDocs.git
   cd LiveDocs
   pnpm install
   cp .env.example .env.local
   ```

2. Fill `.env.local` with your own Neon, Better Auth, Resend, Liveblocks and Cloudinary values.
   Upstash is optional and only powers maintenance mode. The [setup docs](#documentation) explain
   each one.

3. Apply the database migrations and start the app at `http://localhost:3000`:

   ```bash
   pnpm db:migrate
   pnpm dev
   ```

## Running the tests

The test suite (180 tests) runs against an embedded Postgres and needs no external services or
`.env.local`:

```bash
pnpm test
```

CI runs the tests on every pull request into `main`, along with `pnpm typecheck` and `pnpm lint`.

## Documentation

| Doc                                          | Covers                                          |
| -------------------------------------------- | ----------------------------------------------- |
| [Conventions](docs/CONVENTIONS.md)           | Folder architecture, styling, tokens, Git rules |
| [Auth setup](docs/AUTH_SETUP.md)             | Neon, Better Auth, Vercel, account deletion     |
| [Email setup](docs/EMAIL_SETUP.md)           | Resend, OTP verification, password recovery     |
| [Articles](docs/ARTICLES_SETUP.md)           | Article API, limits and document validation     |
| [Sharing](docs/SHARING_SETUP.md)             | Roles, invitations, public links                |
| [Realtime](docs/REALTIME_SETUP.md)           | Liveblocks rooms, permissions, snapshots        |
| [Media](docs/MEDIA_SETUP.md)                 | Cloudinary uploads and downloads                |
| [Maintenance](docs/MAINTENANCE_SETUP.md)     | The maintenance switch                          |
| [Manual test plan](docs/MANUAL_TEST_PLAN.md) | A full click-through test of the app            |

## Project structure

```
src/
  app/                 thin routes only
  modules/<feature>/   components, state, data and utils for each feature
  common-components/   shared UI, including shadcn primitives in ui/
  server/              auth, database, email and service clients
```

## License

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE). You may read, run and
modify the code for non-commercial purposes. Commercial use is not permitted.

## Contact

Built by **Maaz Imran**. [Portfolio](https://maazimran.dev) · [LinkedIn](https://www.linkedin.com/in/maaz-imran-dev/)
