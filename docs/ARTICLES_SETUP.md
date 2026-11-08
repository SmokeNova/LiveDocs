# Article API and persistence

Use the existing environment and Postgres pool. Run `pnpm db:migrate` followed by
`pnpm db:check`; runtime requests and builds never migrate automatically. Migration
`0001_loud_random.sql` adds UUID metadata and cascading JSON document rows. It has
been applied to the configured Neon database with the user's approval.

## API contract

All operations validate the database session and derive the actor from that session.
Never send an owner ID. Foreign and missing UUIDs both return 404. Writes require
the exact configured `BETTER_AUTH_URL` origin; JSON writes require `application/json`.
Responses are private and non-cacheable. Failures expose a safe `{ error: { code,
message } }` envelope.

| Method | Path                  | Input/result                                                            |
| ------ | --------------------- | ----------------------------------------------------------------------- |
| GET    | `/api/articles`       | `scope`, `q`, `sort`, `direction`, `page`, `pageSize`; items and counts |
| POST   | `/api/articles`       | `{}` or `{title}`; creates blank document, returns detail with 201      |
| GET    | `/api/articles/:uuid` | Full title, saved JSON snapshot, revision, dates and document mode      |
| PATCH  | `/api/articles/:uuid` | `{title}` only; the last rename wins                                    |
| DELETE | `/api/articles/:uuid` | Permanent owner-scoped cascading delete; 204                            |

Scopes are `all` (owned plus active account grants), `mine` (owned), and `shared`
(active grants from other owners). Public-only articles never enter these lists.
Owners/Editors can save; Viewers read; owners alone delete/manage access.
See [sharing setup](SHARING_SETUP.md) for capabilities, public viewing and downloads.
Sorts are `updated`, `created`, `title`, in `asc` or `desc`
order with UUID tie-breaking. Page sizes are 10, 25 and 50. Pages are clamped to
the current count. Search matches title/plaintext with literal LIKE metacharacters.
All list queries run in one repeatable-read snapshot. The URL preserves every option.
An `asOf` timestamp gives server/client rows the same relative-time reference during
hydration; fresh queries advance it. Title saves update the detail cache,
creation invalidates list queries and deletion evicts cached detail.

The centralized demo limits are 20 owned articles/account (`MAX_ARTICLES`; shared articles
don't count) and 256 KiB JSONB documents. Creation locks the owner before checking the limit.
Accounts already over the limit keep their articles and can create again once under it. The list
shows a "N of 20 articles" meter beside New Article; at the limit the button (and the palette's
"New article") is disabled with a tooltip saying to delete one. Request bodies are capped at
300 KiB. Every snapshot is validated: tree depth/nodes are bounded, ProseMirror
structure is checked, and unsafe URLs and unknown attributes with a value are rejected. An unknown
attribute that is `null` is accepted: Tiptap upgrades add attributes with null defaults (the Link
mark's `title` did), and rejecting those silently froze the snapshot of every article with a link.
`tests/validate-document.test.ts` runs every node and mark of the editor schema, with all default
attributes, through the validator, so the next such upgrade fails a test instead. Images use HTTPS URLs, with no
upload or base64 storage. A conservative JSONB formatting allowance can reject
a structurally dense document before the DB byte limit.

## Editing

Article bodies are edited live through the realtime server; see [realtime setup](REALTIME_SETUP.md).
The HTTP API never accepts a document body. The server copies the live document into
`article_documents` (content, plaintext and excerpt), which powers lists, search, the public
page and downloads. The title is metadata saved over HTTP after a 600 ms pause, one request at
a time, and announced to everyone in the room. Back, internal links and command navigation wait
for a pending title save and request a final snapshot; the realtime server warns before closing a tab
with edits it has not yet sent.

See [the implementation plan](ARTICLES_IMPLEMENTATION_PLAN.md) for rationale and
[verification](ARTICLES_REVIEW.md) for the completed checks.
