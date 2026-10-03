# Article implementation verification

Verified 4 October 2026 on `feat/article-crud-editor-settings`, based on main after
PRs #2 and #3 merged. The implementation plan was written before code changes.

## Automated checks

- 56 Vitest tests pass across six files. Embedded PostgreSQL applies committed SQL
  and exercises authentication/account isolation plus article UUIDs, CRUD, atomic
  document updates, ownership, literal title/body search, scopes, all sort directions,
  page counts/clamping, stale/concurrent saves, cascading deletion, request/origin/
  session guards, safe errors, document safety and concurrent creation limits.
- Save-queue tests cover typing while a request is pending, acknowledged revisions,
  retries, conflict stops and debounced edits. A formatting-boundary regression keeps
  one link counted once in Insights; hard breaks preserve word boundaries.
- ESLint, TypeScript and the optimized Next.js build pass. Article routes remain
  dynamic and server runtime factories do not enter the client import graph.
- The new migration was applied to the user-approved configured Neon database;
  `pnpm db:check` verified authentication and article tables.

## Browser checks

Created exactly one real account through signup: `livedocs-crud-20261003@example.com`.
Created an article through New Article, changed its title/body and heading formatting,
observed Saved, returned to the list and reopened/reloaded persisted content.
Live counts and the mobile heading-outline action worked. Mine/Shared/search/table
sorting/page-size controls updated URL state and returned real results. Shared showed
the explained empty state. Global search found the actual saved article.

Final review fixed cached-detail acknowledgements and create/delete invalidation so
navigation uses current article state. Relative timestamps use a response `asOf`
clock for deterministic hydration. Immediate back navigation after a title change
saved it before leaving; reopening showed the changed title and preserved body.

Ten temporary articles were created through the same service under that account
to verify page 2 in the browser, then removed through its owner-scoped delete service.
The original writing example remains. No additional real account was created. Settings
changed to Wide, saved successfully and restored that choice after reload.

Desktop (1440×1000), mobile (390×844) and narrow (320×844) editor/settings views were
captured and inspected. The Impeccable detector returned no findings. Independent
finish review matched the incumbent visual system; its one documentation consistency
fix was resolved. See [the design review](EDITOR_SETTINGS_DESIGN_REVIEW.md).
Screenshots stay in ignored `.impeccable/review/`; credentials are not committed.

## Practical limits

One transient Neon connection timeout displayed the workspace retry screen during
browser testing. Reload recovered and restored the article correctly; no acknowledged
content was lost. Embedded tests verify authorization with multiple isolated fixture
users; the live browser used only the single authorized test account.

The delete confirmation UI and server deletion are implemented; permanent deletion
and cascades are verified through the service/HTTP tests and temporary-fixture cleanup.
Unsaved browser history navigation/crashes remain best-effort recovery boundaries;
they are not claimed as durable saves. Sharing/realtime and the other deferred work
listed in the plan are deliberately outside this PR. No deployment or merge performed.
