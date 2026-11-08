# Realtime collaboration

Owners and Editors share a Yjs document served by `@realtime/server`. Viewers receive the same
live content in read-only mode. Postgres stores sharing grants and the validated snapshot used by
the article list, search, public reader, and exports.

## Local setup for the migration draft

1. Build the tarballs from Realtime PR #2 with `pnpm pack:tarballs`. Copy the
   `realtime-*-0.1.0.tgz` files into `.realtime-tarballs/` in this checkout. Run
   `pnpm install --frozen-lockfile`. The lockfile expects these exact tarballs. CI and deploys
   need a distributable package source before this branch is ready to merge.
2. Run local PostgreSQL for LiveDocs. Use a new database and run `pnpm db:migrate` with
   `DATABASE_MIGRATION_URL` explicitly pointed at that database.
3. Run one instance of `@realtime/server` on loopback with SQLite and a generated
   `REALTIME_SECRET_KEY`. Set `REALTIME_HOST=127.0.0.1` and choose a dedicated
   `REALTIME_SQLITE_PATH` for the trial.
4. In a fresh checkout with no `.env.local`, create an ignored `.env.development.local` for
   the local database and auth configuration. Set the following collaboration variables.

| Variable                   | Local value                                  |
| -------------------------- | -------------------------------------------- |
| `REALTIME_SERVER_URL`      | `http://127.0.0.1:4000`                      |
| `REALTIME_SECRET_KEY`      | Same server-only key as the realtime process |
| `NEXT_PUBLIC_REALTIME_URL` | `ws://127.0.0.1:4000`                        |

Run `pnpm exec next dev --hostname 127.0.0.1 --port 3001` with `BETTER_AUTH_URL` set to
`http://localhost:3001`. For a production build on loopback, export the same local values into
the build and start processes. Use the dedicated local database for test accounts and grants.

This draft switches the provider for local testing. An existing article marked `collaborative`
needs its Liveblocks room state transferred before a cutover. The normal seeding path only runs
for articles marked `local`.

## Room lifecycle

| Operation                       | Behavior                                                                                                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/liveblocks-auth`     | Checks the verified session, request origin and Postgres grant, then signs a realtime ID token. The route name stays for compatibility.                                       |
| First open of a local article   | Seeds the room from its Postgres snapshot under the article lock and marks it collaborative.                                                                                  |
| `POST /api/articles/:uuid/sync` | Owner or Editor pulls the room state into Postgres after schema and size validation.                                                                                          |
| Change or revoke a grant        | Updates the targeted member's room permissions before the SQL transaction commits. The realtime server enforces read-only in place and closes revoked sockets with code 4001. |
| Rename an article               | Broadcasts the new title from the server with connection ID `-1`.                                                                                                             |
| Delete an article               | Removes the room after deleting the article. The realtime server closes room sockets with code 4004.                                                                          |

The browser refreshes grants on server access events. LiveDocs currently remounts its room when
the active user's role changes. The server closes only the revoked member's sockets.

The snapshot is normally refreshed 10 seconds after the last local edit, up to 30 seconds while
typing, and on leaving. Signed-in downloads request a fresh snapshot. Public downloads use the
saved snapshot. A document that exceeds the snapshot size limit or fails validation preserves
the last valid snapshot and displays a warning.

Realtime authenticates awareness identities. LiveDocs renders caret names as text and accepts
colors from the collaboration palette. Keep a single copy of Yjs and the pinned, patched
`y-prosemirror` package. Undo uses the Yjs undo manager for the current user's edits.
