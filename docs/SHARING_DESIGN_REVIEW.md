# Sharing and reading design review

> **Historical record (12 October 2026).** On 15 October the `/invitations` page, client-side claim, delivery-event retries and the verify-then-log-in step described here were replaced: invitation emails link to the article or to `/signup?invite=…`, verification signs in and activates invitations on the server, and email status is a simple sent/failed with Resend. See [SHARING_IMPLEMENTATION_PLAN.md](SHARING_IMPLEMENTATION_PLAN.md) for the current contract.

The 12 October 2026 sharing slice extends the existing article workspace on PR #5.
Owners manage email Viewer/Editor grants, invitation state, public viewing and
optional saved TXT downloads. Private Viewers and anonymous link recipients read
through the familiar editor prose and Insights. The independent final Impeccable
finish reviewer returned **SHIP**, with no material fixes; the bounded
Operate/Read verification ceiling was reached.

## Visual direction and behavior

- Preserved Carbon/Obsidian surfaces, Signal Yellow, Inter, the canonical logo,
  neutral hairlines and the existing control hierarchy. This precise incumbent
  extension required no new visual-world selection, comp or seed.
- The owner dialog separates invitation entry, People with access and public
  policy. Roles, active/pending verification and provider delivery states use
  explicit text. Long addresses wrap, and ten recipient rows scroll within a
  viewport-bounded dialog. Narrow layouts retain the same task order.
- Private Viewer reading keeps authenticated workspace navigation; public reading
  uses a quieter logo/Sign in header. Both present a static title, real owner
  attribution, saved prose, disabled task checkboxes and actual Insights/outline
  navigation. Writing controls and save state are absent from reading surfaces.
- The persisted inbox displays current sharing information and unavailable states,
  supports mark-read and rechecks access before opening. Access loss stops queued
  saves; the recovery state retains already-local dirty text and offers local draft
  download, a viewing-access check and a route back to articles.
- Public viewing and private grants remain separate. The owner-facing explanation
  makes clear that a revoked private recipient can still read an enabled public
  link, and re-enabling public viewing reuses the same UUID URL. Downloads contain
  saved state and depend on the owner's flag.

## Final raster evidence

All eleven final JPG captures were opened and valid. Desktop captures are
1440×1000; mobile captures are 390×844; narrow captures are 320×844. No horizontal
page overflow was observed. The evidence is local and ignored under
`.impeccable/review/sharing-20261012/`.

| Capture                      | Final surface/state                       |
| ---------------------------- | ----------------------------------------- |
| `share-desktop.jpg`          | Owner sharing on desktop                  |
| `share-mobile.jpg`           | Owner sharing on phone                    |
| `share-narrow.jpg`           | Owner sharing at 320px                    |
| `public-desktop.jpg`         | Public prose and desktop Insights         |
| `public-mobile.jpg`          | Public phone reading                      |
| `public-mobile-insights.jpg` | Public phone Insights dialog              |
| `public-narrow.jpg`          | Public reading at 320px                   |
| `viewer-mobile.jpg`          | Private Viewer in the authenticated shell |
| `inbox-mobile.jpg`           | Persisted sharing inbox on phone          |
| `access-loss-mobile.jpg`     | Editing ended with local draft recovery   |
| `revoked-mobile.jpg`         | Unavailable article after revoked access  |

Captures combine actual local application/account flows with temporary layout-only
recipient fixtures for long-address and ten-row density checks. Those fixtures are
review evidence, not shipped product content or synthetic collaboration. The
Impeccable detector ran once and returned `[]`. Final browser evidence used the
development server; production-server browser verification was not completed.

## Functional evidence and limits

The parent session exercised two actual Mail.tm test accounts through invitation,
signup OTP verification and verified claim. It also checked immediate access for
an existing verified recipient, Viewer/Editor permissions, Editor saves, downgrade,
revocation and persisted inbox mark-read. Saved TXT endpoint bytes and the
disabled-download 403 were verified. The local draft download control was
exercised, but actual browser file delivery was not verified.

Final automated validation passed 103 tests across eleven files, lint and the
production build. The two test LiveDocs accounts and their two articles/dependent
records, both Mail.tm inboxes and local fixture credentials were removed. The
existing users, credentials, profiles and article documents compared unchanged.

This is a UI finish verdict supported by the stated flows. No screen-reader test,
independent backend review or deployment certification was performed. Full access,
delivery, revision and rollout contracts are recorded in
[SHARING_IMPLEMENTATION_PLAN.md](SHARING_IMPLEMENTATION_PLAN.md) and
[SHARING_SETUP.md](SHARING_SETUP.md); technical validation belongs in
[SHARING_REVIEW.md](SHARING_REVIEW.md).

## Documentation and drift

PRODUCT.md and the editor/workspace briefs now describe current capabilities.
Dedicated sharing and public-reader briefs record their Operate and Read modes.
The incumbent `../DESIGN.md` and `.impeccable/design.json` were deliberately
preserved byte-for-byte; no global design refresh or token rewrite was performed.

Their product narratives are stale: the parent design overview and deferred
sharing section still describe sharing, email verification and password recovery
as deferred, and the sidecar overview still describes owner-only articles and
deferred sharing/email capabilities. This is narrative drift, not permission to
alter the established visual world. Use PRODUCT.md, current surface briefs and
the sharing contract for current behavior. Refreshing the global visual documents
is separate work.
