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
| GET    | `/api/articles/:uuid` | Full title, JSON content, revision, dates and document mode             |
| PATCH  | `/api/articles/:uuid` | `{revision, title?, content?}`; at least one edited field               |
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
hydration; fresh queries advance it. Acknowledged saves update the detail cache,
creation invalidates list queries and deletion evicts cached detail.

The centralized demo limits are 100 articles/account and 256 KiB JSONB documents.
Creation locks the owner before checking the limit. Request bodies are capped at
300 KiB; validation also bounds tree depth/nodes, validates ProseMirror structure,
and rejects unknown attributes and unsafe URLs. Images use HTTPS URLs, with no
upload or base64 storage. A conservative JSONB formatting allowance can reject
a structurally dense document before the DB byte limit.

## Editing and recovery

The editor queries the detail API and initializes one Tiptap instance. Title/body
changes debounce for 800ms and save serially. Typing during a request is saved next
with the acknowledged revision. Saved means the current draft was acknowledged.
Stale revisions return 409 and stop autosave: download the local draft, then discard
and load the latest copy. Database/network failures preserve edits and offer retry.

Back, internal links, command navigation and sign-out wait for pending saves.
Reload/close warns about unsaved changes. Per-account/article session storage offers
best-effort recovery within the same tab. Browser back/forward, crashes, disabled
storage and forced closes are not guaranteed save boundaries. API acknowledgements
remain the durable source; there is no unload beacon or silent last-writer overwrite.

## Future collaboration

Ownership remains immutable. Viewer/Editor grants are implemented by the sharing
migration. Collaboration rooms remain separate; `article:<uuid>` is a suitable room ID.
Seed the validated JSON exactly once when moving `documentMode` to collaborative,
then disable local HTTP writes before enabling the Yjs provider. Add portable CRDT
storage and one snapshot writer; do not race JSON autosave against CRDT updates.
Presence/caret primitives remain available but no synthetic collaborators are rendered.

See [the implementation plan](ARTICLES_IMPLEMENTATION_PLAN.md) for rationale and
[verification](ARTICLES_REVIEW.md) for the completed checks.
