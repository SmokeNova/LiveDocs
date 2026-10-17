# Persistent articles, editor and settings

Approved 3 October 2026. This plan supersedes the article/comments portions of the
older parent plans. PRs #2 and #3 are merged; this branch starts from updated main.

## Scope and acceptance

Create a private article, browse a paginated owned list, search title and document
text, use all existing access filters and sort controls, open its UUID route,
rename/edit the full Tiptap document, reload persisted content, and confirm deletion.
All reads and writes validate the database session. Another account must see neither
the article nor its contents and cannot mutate it. Sharing, realtime, publishing,
imports, email verification and password recovery are deferred. Shared with me
truthfully returns an empty result until grants exist.

## Storage and domain boundary

- Keep the existing Neon/node-postgres/Drizzle foundation and append migrations.
- `articles`: database-generated UUID, immutable owner FK to Better Auth's text ID,
  bounded title, created/updated timestamps, monotonically increasing revision,
  document mode (`local` initially). Index owner and timestamps; UUID is the final
  stable sort tie-breaker. No numeric article IDs or title-derived URLs.
- `article_documents`: one row per article, cascading FK, portable ProseMirror JSON,
  derived plaintext and excerpt. Metadata and document creation/update commit together.
  No persisted presence, fictitious contributors, rendered HTML or comments.
- One service owns authorized operations; a repository owns SQL. HTTP is a thin
  transport. Client types/schemas never import database runtime code.
- A modest centralized 100-article limit and 256 KiB document limit protect the demo.
  Creation locks the owner row before counting/inserting so parallel requests cannot
  exceed the limit. Request body, tree depth and node count are bounded before
  validating against the same Tiptap schema used by the editor.
- A save must supply the last known revision. The service locks the article and
  rejects stale writes with 409. It never silently overwrites another tab's changes.
  Delete is confirmed and permanent, cascading only the authorized article document.
  Trash/undo/retention infrastructure is outside this slice.

## HTTP and list state

`GET/POST /api/articles`, `GET/PATCH/DELETE /api/articles/:uuid`. Writes require the
configured same origin and JSON where applicable. Return safe errors (400 invalid
input, 401 no session, 403 invalid origin, 404 absent/inaccessible, 409 stale revision,
413 oversized request, 422 document invalid, 429 article limit, 503 database failure).
Ignore no owner-supplied input: strict input schemas reject it.

List parameters: `scope=all|mine|shared`, bounded `q`, `sort=updated|created|title`,
`direction=asc|desc`, `page`, `pageSize=10|25|50`. Numbered offset pagination fits the
small bounded portfolio workspace and its Previous/Next UI; reconsider keyset
pagination if the product becomes unbounded. Return matching count, overall owned
count, clamped page and rows from one consistent transaction snapshot. Escape LIKE
metacharacters; all user inputs stay SQL parameters. URL state supports reload and
back/forward. TanStack Query handles cancellation, caching and mutation invalidation;
the list's first render loads directly through the service rather than self-fetching.
The global palette uses the same real list API and real create operation.

## Editor saving and future collaboration

The detail page checks session/UUID, then the editor queries the detail API. Content
is loaded once into Tiptap; query revalidation must never replace dirty editor state.
Title/body changes queue a debounced serialized save with the latest revision.
Typing during a request schedules the next save. Saved means the acknowledged
payload equals the current draft. Network errors preserve the draft and offer retry;
409 stops autosave and offers a local JSON download before loading the latest copy.
Pending drafts have unload protection; leaving through the article link waits for
save. Never advertise browser storage or best-effort unload requests as durable saving.

When Yjs arrives, explicitly migrate `local` documents to collaborative mode with
the validated JSON as the initial seed. Disable this HTTP document writer before
enabling the collaboration provider. Add room/grants/portable CRDT state and a single
provider snapshot writer then; do not let stale JSON autosave race CRDT updates.
Room identity can be deterministically `article:<uuid>` without speculative room
creation today. Ownership remains separate from future Viewer/Editor grants.
Preserve the yellow-free named caret/presence primitives for that later integration,
but do not render synthetic people as active participants now.

## Visual direction

Impeccable Operate refinement within the existing Inter, charcoal and Signal Yellow
system. Articles, editor and settings share a full-width 64px app header with 20px
phone / 24px desktop padding while preserving main body gutters. The editor adds a
(superseded 17 October 2026: the editor now uses the shared header; see README) article identity, save status and Insights,
then the familiar formatting toolbar, editable title and generous prose measure.
Its Insights-only rail uses a 2x2 metric panel with reading time, a separate H1/H2/H3
structure panel with real link/image/code counts, and a navigable outline. Mobile
rail uses a focus-managed dialog. Initial editor API/bundle loading shows a centered
yellow spinner below the shared header; list/settings loading preserves structure,
labels and controls, with shared subtle yellow shimmer only on dynamic data. The
article date column stays visible at every width and shows Created for created
sorting or Updated otherwise; title/date headers reverse direction and the sort
menu closes on selection. Remove comment UI/anchors, fixture activity/contributions and demo sharing
actions coherently. Settings: clear page introduction and section navigation, grouped
identity/preferences rows, visual width choices and a durable save footer. Preserve
existing name/preferences persistence and truthful unavailable account operations.

## Verification and delivery

Apply committed migrations to PGlite for integration tests: CRUD, UUIDs, persistence,
ownership, literal search, scopes, every sort/direction, pagination, optimistic
concurrency, document safety/bounds, concurrent quota checks, HTTP session/origin
guards and safe errors. Apply migrations/check readiness against the user-approved
configured Neon DB. Create exactly one browser test account through signup, exercise
real article flows and settings, inspect desktop/mobile layouts in bounded passes,
run the Impeccable detector and independent finish review. Run tests/lint/types/build,
review the diff, commit/push/open PR, attach it, and update the parent handoff with
actual validation and remaining scope. No deployment or merge is requested.
