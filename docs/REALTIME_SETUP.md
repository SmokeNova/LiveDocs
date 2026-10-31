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

**Keep the database and the key together.** An article's live document lives in the Liveblocks
project that first opened it. Pointing a local server at the production database with a dev key
makes every already-live article fail: `POST /api/liveblocks-auth` returns 503 and the server logs
`Collaboration request failed (LiveblocksError 404). The room isn't in this Liveblocks project`.
Use the production key with the production database (or a dev database with the dev key). Never
fix it by creating the room in the dev project: edits there would overwrite the production
snapshot and then be lost when production's room syncs again.

## How it works

| Piece                           | Responsibility                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `POST /api/liveblocks-auth`     | Verified session, exact origin, rate limit, central grant check, copies the grant into the room, then ID token  |
| Room seeding                    | Under the article row lock: create the private room, write the saved JSON only if the room is empty, flip mode  |
| `POST /api/articles/:uuid/sync` | Owner/Editor only. The server reads the room, validates the document and updates `article_documents` if changed |
| `PATCH /api/articles/:uuid`     | Title only (`{title}`); last rename wins and the server broadcasts it to the room                               |
| Downloads                       | Signed-in downloads refresh the snapshot first; public downloads serve the snapshot as-is                       |
| Delete                          | Deletes the article, then its room (best effort, logged)                                                        |
| Account deletion                | Removes the person from live rooms they could open (reconnecting, before commit), then deletes their own rooms  |

- **Access:** the auth endpoint returns a Liveblocks **ID token** (who you are). What you may do
  lives in the room's permissions, which Liveblocks checks on every connect: Owners and Editors
  get `*:write`; Viewers get `*:read` plus `room:presence:write`, so Liveblocks rejects their
  document writes even from a modified client. Rooms have no default access.
- **Grants stay the source of truth.** The auth endpoint copies your current grant into the room
  each time you connect (under a shared lock on the article row, so it can't undo a concurrent
  revoke). A new grant on an article that already has a room is also copied in when it's made,
  inside the sharing transaction (best effort), so the recipient's first connect is admitted.
  Otherwise sharing only ever narrows the room: a revoke or downgrade removes or lowers the member
  in Liveblocks and reconnects the room **before** the change commits. Liveblocks keeps open
  connections as they are when permissions change, so the reconnect is what makes every client
  re-check (we drop the room's empty Storage document, which disconnects everyone and leaves the
  Yjs document alone). If Liveblocks can't be updated the change rolls back and the Owner retries.
  Everyone else in the room sees a reconnect of about a quarter of a second.
- **Server events:** after a sharing change the server broadcasts `{type: "access"}` and after a
  rename `{type: "title"}`. Clients trust only server events (`connectionId === -1`), because any
  member, Viewers included, can broadcast. `access` (or the room reporting read-only while the UI
  is editable) re-checks the grant at once. A refused connection (4001, or a refused token) is checked against
  our own access API first: while the grant still exists the room reconnects with backoff for about
  two minutes, and only a missing grant shows the unavailable screen. An article that returned
  404 re-checks every 5 s for about ten minutes, so a link opened just before it was shared opens
  by itself.
- **Snapshots:** clients request a sync 10 s after the last local change (at most every 30 s),
  on leaving, before sharing, and once on open to catch up. The server never trusts document
  content from the browser; it reads Liveblocks directly. Concurrent syncs are ordered by the
  article row lock. A document that fails validation (unsafe link, over 256 KiB) keeps the
  previous snapshot and logs the error code with the offending `node.attribute` name, never its
  value. The sync response then carries `problem` (for example `DOCUMENT_TOO_LARGE`), and the
  editor shows a warning strip saying the public link, downloads and search still show the last
  version that saved; the next sync without a problem clears it.
- **Carets:** names and colours come from the auth endpoint, but awareness is client-writable,
  so carets accept only `var(--color-collab-N)` colours and render names as text.
- **Undo:** the Yjs undo manager replaces Tiptap's history and only reverts your own edits.
  `y-prosemirror` 1.3.7 (the latest release) is patched through pnpm
  (`patches/y-prosemirror@1.3.7.patch`): when undo removes the node that was selected, for
  example an image pasted at the end of the document, it used to throw while restoring the
  selection, and the editor and the shared document stopped matching. The patch falls back to a
  text cursor next to it. Drop it once upstream guards `restoreRelativeSelection`.

## Limits

- The snapshot can lag the live document by about 10 s, longer if every tab closes abruptly; the
  next open catches it up.
- Revoking or downgrading takes effect for open connections within about a second, including a
  modified client (verified live on 17 October 2026). Upgrades apply on the person's next connect,
  which the `access` event triggers at once.
- Signing out or resetting a password does not end an ID token already issued (up to 60 minutes)
  while the person still holds a grant; Liveblocks has no per-user disconnect. Removing their
  access does.
- Free plan: up to 10 simultaneous connections per room, 3,000 multi-person minutes per month
  (solo editing is free), and the Liveblocks badge stays visible. Sharing allows the owner plus 9
  people, so ten people fit a room (one tab each; extra tabs count as extra connections).
- The badge: Liveblocks adds it when a room connects and never removes it. `CollaborationRoom`
  places it bottom-left (clear of the toasts) and removes it on unmount, so it doesn't stay over
  the list or Settings; the next room adds it back. Liveblocks' own badge has a hide button.
- Comments, mentions, offline editing, version history and the `ydocUpdated` webhook are not used.
