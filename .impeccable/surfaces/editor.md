# Article editor

Mode: Operate. Refine the existing editor in the established Signal Yellow world.

THESIS: A durable writing surface whose save state and current access are trustworthy, framed
as a document page rather than a bare column.

OWN-WORLD: Inter, near-black canvas, Carbon chrome, neutral hairlines and modest
corners. Existing yellow action/focus vocabulary. The user asked (17 October 2026) for richer
Insights, so its length card carries a small local Signal wash; no other new glow.

FIRST VIEWPORT: One shared 64px application header. The editor portals into it: a centred
article title (truncating, with a visible pencil that opens a rename popover; Viewers see static
text) above a save-state and role line, then live avatars, Download (when allowed), Insights and
the primary Share. Search becomes an icon; on phones the title sits beside the logo and Insights,
Download, search and "Here now" fold into a ⋯ menu. Below it a left-aligned 44px toolbar: undo,
a text-style menu (icon + label, items previewed at their sizes with shortcuts), marks, lists,
alignment, link/image popovers, table, divider and a live word count at the far end; every
button has a tooltip with its shortcut. The body is a darker void canvas holding a raised
`bg-sheet` document page (808px comfortable / 888px wide, 64px margins), full-bleed on phones.
The title, owner and word count no longer sit in the document.

INSIGHTS: Desktop 340px rail (slides in), tablet right sheet, phone bottom sheet. Cards: Length
(words, reading time, characters/paragraphs/headings), Structure (H1/H2/H3 proportion bar and
legend, links/code/images), Outline (indented, current section tracked from scroll, jump on
select, guided empty state) and Details (owner, your access, created, here now). The public
reader uses the same panel with author and updated date.

STORY: Owners and email Editors open a UUID article, rename it from the header, write in the
live document and see Connecting/Saving/Saved/Offline. Owners manage access through Share.
Viewers keep the same header and page with a static title, "Live · View only" and no toolbar.

IN-DOCUMENT CONTROLS (31 October 2026, from the production smoke test): writers get a link bar
under the link the cursor is in (address, open, copy, edit in place, remove; Ctrl/⌘-click opens
from the text), a table bar above the table (rows, columns, header row, delete table), and a
column of round remove/alt-text actions just right of each image (inside its top-right corner on
phones), shown on hover, focus or selection; alt text opens a small dialog. Bars reuse the
popover surface and 28px toolbar buttons with tooltips, mount on `document.body`, and never
appear for Viewers. H3 is 21px in Paper (32/26/21 over 16px body).

FEEDBACK: Offline, title-not-saved and unsupported-content states are slim toned notices above
the document. No access, access ended, failed to load and unavailable public links use the
shared `StatusScreen` (toned icon tile, heading, reason, primary way out, footnote). Initial
article and editor-bundle loading keep the centred yellow spinner. Reduced motion is honoured.

FINISH: 17 October 2026 refresh verified in the browser at 1440, 1280, 1100, 900 and 375px
(header fit and no horizontal overflow, rename save/restore, link validation, outline tracking,
bottom sheet, phone menu); detector `[]`. Not exercised: a Viewer session and a real second
person's avatars in the new header.
