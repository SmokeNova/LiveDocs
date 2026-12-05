# Realtime collaboration

Owners and Editors share a Yjs document served by `@realtime/server`. Viewers receive the same
live content in read-only mode. Postgres stores sharing grants and the validated snapshot used by
the article list, search, public reader, and exports.

## How the app uses `@realtime` (0.2 API)

LiveDocs uses the library's general-purpose API; nothing in the library is specific to this app.

| Concern           | Where                                              | Library API                                                                                                                                      |
| ----------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Server operations | `src/server/realtime.ts` (the app's `RoomGateway`) | `RealtimeAdmin`: `ensureRoom`, `getDocument`, `updateDocument`, `setUserAccess`, `createToken`, `disconnect`, `broadcastEvent`, `deleteRoom`     |
| Who a person is   | `collaboration-service.ts`                         | `createToken(userId, { info })`. `info` is this app's `CollaboratorInfo` (name, color, colorIndex, avatar); the library treats it as opaque JSON |
| Who may do what   | sharing service                                    | Rooms are private (`ensureRoom` with no default access); each member gets a stored grant with `setUserAccess`. Token grants are not used         |
| Connection        | `collaboration-room.tsx`                           | `<RealtimeProvider url authEndpoint preventUnsavedChanges>`, `useErrorListener` (`reason`: `access-denied`, `room-not-found`)                    |
| Typed room hooks  | `state/room-context.ts`                            | `createRoomContext<{}, CollaboratorInfo, RoomEvent>()` gives typed `RoomProvider`, `useOthers`, `useSelf`, `useEventListener`                    |
| Editor            | `rich-text-editor.tsx`                             | `useRealtimeExtension({ caret })` from `@realtime/react-tiptap`                                                                                  |
| First paint       | `state/use-document-synced.ts`                     | `useIsDocumentSynced()`                                                                                                                          |
| Moving rooms      | `scripts/move-rooms.ts`                            | `RealtimeAdmin#getDocument` / `updateDocument`                                                                                                   |

## Local setup for the migration draft

1. The `@realtime/*` packages are committed as tarballs in `.realtime-tarballs/`, so
   `pnpm install --frozen-lockfile` works locally, in CI and on Vercel without registry access.
   The lockfile pins each tarball's checksum. To update them, run `pnpm pack:tarballs` in the
   realtime repository, copy the `realtime-*-0.2.0.tgz` files you need here (not the server),
   run `pnpm install`, and commit the tarballs with the lockfile. Before rollout, replace them
   with versioned packages from a registry.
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

## Moving existing articles

Seeding only runs for articles marked `local`. An article already marked `collaborative` has its
live document in Liveblocks. The realtime server never creates a room implicitly, so until that
document is moved the article is refused with `ROOM_NOT_READY`. People see "still being moved",
the saved copy is never overwritten, and downloads keep serving it.

`pnpm rooms:move` copies the raw Yjs document of every collaborative article. It is a dry run
unless `--apply` is passed. It reads back each write, and it exits non-zero when a room needs a
person. Yjs updates merge, so running it again adds late edits without losing any.

| Status                | Meaning                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `would-move`          | Dry run: will be copied.                                                                     |
| `moved`               | Copied and verified.                                                                         |
| `up-to-date`          | The target already has everything the source has.                                            |
| `missing-source`      | Liveblocks has no such room. Decide whether to recover it from the saved copy.               |
| `empty-source`        | The Liveblocks room has no document. Check before recovering from the saved copy.            |
| `undecodable`         | The bytes aren't a document this schema can read.                                            |
| `too-large`           | Over the realtime server's 16 MiB limit.                                                     |
| `mismatch` / `failed` | The write didn't read back intact, or a request failed. Re-run.                              |
| `target-has-document` | `--from-snapshot` only: the room already has a document, so the saved copy is not merged in. |

Each run needs `DATABASE_URL`, `REALTIME_SERVER_URL` and `REALTIME_SECRET_KEY`, plus
`LIVEBLOCKS_SECRET_KEY` unless only the saved copy is used. Run it from a trusted machine and
never paste the keys into logs.

Cutover:

1. Back up the Postgres database and keep the Liveblocks project.
2. Run `pnpm rooms:move` (dry run) against production and resolve every flagged room.
3. Deploy the realtime server, then deploy LiveDocs with the realtime variables. From now on,
   collaborative articles that haven't been moved show "still being moved".
4. Run `pnpm rooms:move --apply`. Moved articles open immediately.
5. Tabs still open on the old version can keep editing in Liveblocks until they reload. The
   report counts people still connected there. Run `pnpm rooms:move --apply` again once that
   count is zero, so their last edits merge in.
6. Recover individual rooms only when the saved copy is acceptable, since it can lag the live
   document: `pnpm rooms:move --apply --from-snapshot --only <article id>`. It only fills an
   empty room.

Rollback: `pnpm rooms:move --apply --to liveblocks` merges edits made on the realtime server
back into Liveblocks, then redeploy the previous LiveDocs version.

## Room lifecycle

| Operation                       | Behavior                                                                                                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/liveblocks-auth`     | Checks the verified session, request origin and Postgres grant, then signs a realtime ID token. The route name stays for compatibility.                                       |
| First open of a local article   | Seeds the room from its Postgres snapshot under the article lock and marks it collaborative.                                                                                  |
| `POST /api/articles/:uuid/sync` | Owner or Editor pulls the room state into Postgres after schema and size validation.                                                                                          |
| Change or revoke a grant        | Updates the targeted member's room permissions before the SQL transaction commits. The realtime server enforces read-only in place and closes revoked sockets with code 4001. |
| Rename an article               | Broadcasts the new title from the server with connection ID `-1`.                                                                                                             |
| Delete an article               | Removes the room after deleting the article. The realtime server closes room sockets with code 4004.                                                                          |

The browser refreshes grants on server access events. Losing write access keeps the same room
and socket, because the server already made the connection read-only; the editor rebuilds as
read-only. The editor is only editable when both our grants and the room allow writing. When
the grants allow editing but the room stays read-only for a second (a promotion, even one that
lands before the page noticed a downgrade), the page re-reads its grants and, if they still allow
editing, remounts the room so the new token request copies the wider grant under the article
lock. The server closes only the revoked member's sockets. A deleted article (code 4004) leaves
the editor immediately.

The snapshot is normally refreshed 10 seconds after the last local edit, up to 30 seconds while
typing, and on leaving. Signed-in downloads request a fresh snapshot. Public downloads use the
saved snapshot. A document that exceeds the snapshot size limit or fails validation preserves
the last valid snapshot and displays a warning.

Realtime authenticates awareness identities. LiveDocs renders caret names as text and accepts
colors from the collaboration palette. Keep a single copy of Yjs and the pinned, patched
`y-prosemirror` package. Undo uses the Yjs undo manager for the current user's edits.
