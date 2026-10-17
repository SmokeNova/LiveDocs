# Articles workspace and shell

Mode: Operate. Refinement of the existing black/Signal Yellow workspace.

THESIS: One coherent browsing surface, with calm document rows and a clear path to finding an article.

OWN-WORLD: Deeper black neutrals, Inter with deliberate medium/strong emphasis, modest rounded controls and Signal Yellow primary actions. The sticky header is opaque with a subtle glossy sheen. Yellow glow is confined to the explicitly requested global-search strip and existing auth hover feedback.

STORY: Scan owned and actively shared UUID articles, change URL access scope/search/sort/page, then open the persisted article with its current Owner, Editor or Viewer capabilities. The global palette queries accessible articles and offers working create/settings actions. Owner row menus open sharing. A persisted sharing inbox replaces the removed fixture inbox; current titles/roles and unavailable states reflect real access.

FIRST VIEWPORT: A shared full-width 64px header with navigation/search/account controls and 20px phone / 24px desktop side padding; a 1280px workspace, title and action, aligned 40px filters, and a neutral table header. Preserve the main body gutters of 16px on phones / 32px from 640px. Rows emphasize document titles, with secondary details and quiet action icons. Article, date and action columns remain visible at every width; Access appears at 640px and People at 768px. The date label and values show Created for created sorting and Updated otherwise.

FORM: Refine the existing top-bar/table composition; no new surface or concept tournament. Global search has a glowing input strip and a separate results panel with a visible 12px gap and transparent space between them.

FEEDBACK: Fast, reduced-motion-aware control and popup feedback; clear hover/focus states, keyboard search selection, loading/error/retry feedback, owner-only confirmed deletion, responsive overflow handling and a helpful no-results state. Title/date column headers reverse the active sort direction; the criterion menu closes on selection, with no separate direction button. Loading retains the page title, tabs, filters, table headers, row icons/actions and pagination; only unknown data uses the shared subtle yellow shimmer. Inbox rows support persisted mark-read, bounded unread counts and twenty-row pages, and recheck access before opening. Preserve the established visual identity while serving real authenticated data.

FINISH: The sharing extension received an independent SHIP verdict on 12 October 2026, with no material fixes and the Operate/Read ceiling reached. Final inbox phone evidence and actual-account mark-read checks are recorded in `docs/SHARING_DESIGN_REVIEW.md`. The prior workspace review remains historical evidence for the incumbent composition. The visual authority and sidecar are preserved unchanged; current capability prose lives in PRODUCT.md and these surface briefs.

INBOX (17 October 2026): skeleton rows while loading, unread count and "Mark all read" (`PATCH /api/notifications`), Today/Earlier groups, kind icons, tinted unread rows, revoked rows collapsed into one "no longer shared" line counted by article, error state with retry. Settings: section nav tracks the visible section, "Coming later" is a badge, and the save bar appears only with unsaved changes.
