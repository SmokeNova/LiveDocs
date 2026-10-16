# Realtime collaboration

Owners and Editors type in the same article at the same time; Viewers watch it change live.
Everyone in the room sees named carets, selections and an avatar stack. Liveblocks hosts the
live Yjs document; Postgres keeps the portable snapshot that the list, search, public page and
downloads read. Our sharing grants stay the only source of access.

## Setup

1. Create a free project at [liveblocks.io](https://liveblocks.io) and copy its **secret** key
   (`sk_dev_…` for development, `sk_prod_…` for production).
2. Set `LIVEBLOCKS_SECRET_KEY` in `.env.local` (and in the Vercel project for deployments). It is
   server-only. No public key is used.
3. No migration is needed. `articles.document_mode` already exists and moves from `local` to
   `collaborative` the first time someone opens an article.

Without the key, the editor shows that live collaboration is not configured; lists, sharing and
the public page keep working from the saved snapshot.

## How it works

| Piece                           | Responsibility                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `POST /api/liveblocks-auth`     | Verified session, exact origin, rate limit, central grant check, then a token for exactly one `article:<uuid>`  |
| Room seeding                    | Under the article row lock: create the private room, write the saved JSON only if the room is empty, flip mode  |
| `POST /api/articles/:uuid/sync` | Owner/Editor only. The server reads the room, validates the document and updates `article_documents` if changed |
| `PATCH /api/articles/:uuid`     | Title only (`{title}`); last rename wins and is broadcast to the room                                           |
| Downloads                       | Signed-in downloads refresh the snapshot first; public downloads serve the snapshot as-is                       |
| Delete                          | Deletes the article, then its room (best effort, logged)                                                        |

- **Tokens:** Owners and Editors get `*:write`; Viewers get `*:read` plus `room:presence:write`,
  so Liveblocks itself rejects their document writes. Rooms are created with no default access.
- **Snapshots:** clients request a sync 10 s after the last local change (at most every 30 s),
  on leaving, before sharing, and once on open to catch up. The server never trusts document
  content from the browser; it reads Liveblocks directly. Concurrent syncs are ordered by the
  article row lock. A document that fails validation (unsafe link, over 256 KiB) keeps the
  previous snapshot and logs the error code.
- **Carets:** names and colours come from the auth endpoint, but awareness is client-writable,
  so carets accept only `var(--color-collab-N)` colours and render names as text.
- **Undo:** the Yjs undo manager replaces Tiptap's history and only reverts your own edits.

## Limits

- The snapshot can lag the live document by about 10 s, longer if every tab closes abruptly; the
  next open catches it up.
- Revoking or downgrading access is enforced by Liveblocks only when a new token is issued.
  Tokens last 60 minutes and the Liveblocks client reuses them across reconnects. Our editor's
  30 s access check remounts the room with a new client on any role change, so normal browsers
  lose write access within about 30 s (verified live). A modified client that keeps its old token
  can keep writing for up to 60 minutes after a downgrade or revocation (also verified live).
- Free plan: up to 10 simultaneous connections per room, 3,000 multi-person minutes per month
  (solo editing is free), and the Liveblocks badge stays visible.
- Comments, mentions, offline editing, version history and the `ydocUpdated` webhook are not used.
