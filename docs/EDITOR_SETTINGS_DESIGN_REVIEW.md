# Editor, settings and shared chrome design refinement

This Impeccable Operate refinement preserves the incumbent visual system in
`../../DESIGN.md`: Inter, JetBrains Mono, charcoal surfaces, Signal Yellow, the supplied
golden layered logo, restrained controls and hairline structure. Surface contracts
live in `.impeccable/surfaces/workspace.md`, `editor.md` and `settings.md`. The follow-up
changes shared chrome, loading feedback, Insights composition and list sorting within
that world. Tokens and sidecar component previews remain unchanged.

## Original CRUD review

The initial private-article implementation retained contextual editor chrome, a 44px
toolbar, 40px desktop / 32px phone title, generous prose and a 340px Insights rail that
becomes a dismissible dialog below 1024px. Real document statistics and heading
navigation replaced synthetic activity and Contributions. Settings retained Carbon
containers, aligned 44px fields, spellcheck/width preferences and a sticky Reset/Save
footer. Private UUID articles and revisioned Tiptap persistence support real save labels;
deferred account operations remain explained rather than simulated.

That original review used eight captures: `editor-desktop.jpg`, `editor-mobile.jpg`,
`editor-320.jpg`, `editor-mobile-insights.jpg`, `settings-desktop-viewport.jpg`,
`settings-mobile-viewport.jpg`, `settings-mobile-writing.jpg` and `settings-320.jpg`.
Its independent reviewer found the visual identity matched/adapted the incumbent and
requested reconciliation of historical demo descriptions with the private-article
scope. The parent design document and sidecar narrative were reconciled while
preserving the token metadata, component previews and confirmed identity.

## Follow-up refinement and current behavior

- Articles, editor and settings use the same full-width 64px app header, with 20px
  phone / 24px desktop side padding. Main body gutters stay unchanged. The editor
  adds a 56px article bar for back navigation, truncated article identity, save status
  and Insights beneath it, followed by the existing formatting toolbar.
- Insights groups words, characters, paragraphs and headings in a 2x2 metric panel
  with a reading-time footer. A separate structure panel shows H1/H2/H3 counts and
  real links, code blocks and images, followed by the navigable outline. Its desktop
  rail and phone dialog keep the writing surface dominant. Comments and fake charts
  remain absent.
- List and settings loading keep their structure, labels, copy and controls visible.
  The list preserves tabs, filters, table headers, row icons/actions and pagination;
  settings preserves navigation, fields, switch, width options and save footer.
  Only unknown data uses the shared subtle yellow shimmer. Initial editor API and
  bundle loading show a centered yellow spinner below the shared app header. Motion
  respects reduced-motion preferences.
- The separate sort-direction button is removed. Title/date headers reverse active
  sorting; the criterion menu closes on selection. The date column stays visible at
  desktop, 390px and 320px. Created sorting uses the Created label and created
  timestamp; other sorts show Updated and updated timestamps.

## Follow-up evidence and verdict

The independent reviewer inspected all 17 follow-up captures in `.impeccable/review/`:

- List: `ui-list-desktop.jpg`, `ui-list-mobile.jpg`, `ui-list-320.jpg`,
  `ui-list-live-loading.jpg`, `ui-list-loading-desktop.jpg`,
  `ui-list-loading-mobile.jpg`.
- Editor: `ui-editor-desktop.jpg`, `ui-editor-mobile.jpg`, `ui-editor-320.jpg`,
  `ui-editor-mobile-insights.jpg`, `ui-editor-loading-desktop.jpg`,
  `ui-editor-loading-mobile.jpg`.
- Settings: `ui-settings-desktop.jpg`, `ui-settings-mobile.jpg`, `ui-settings-320.jpg`,
  `ui-settings-loading-desktop.jpg`, `ui-settings-loading-mobile.jpg`.

Loading captures used the actual loading components, including temporary real-component
routes for reliable capture. Those routes were removed before the production build.
Later verification used port 3001; port 3000 was left untouched after the user reported
an existing service there.

The full follow-up review scored one sorting finding: the date sort control needed to
remain available on phones and pair Created/Updated with the corresponding timestamp.
After the fix, the reviewer rechecked canonical desktop/390px/320px list captures and
loading views. The final finding status is **Resolved**: date controls and direction
arrows remain accessible, source pairs the selected date label with its timestamp and
`aria-sort`, and loading rows mirror the revised structure. The reviewer found no
material regression, marked remaining checks Clear and returned disposition **ship**.
The prior full review remains applicable to unchanged surfaces. No numeric score was
provided.

Source reconciliation sampled the shared header, editor article bar and Insights,
list table/rows/filters, common skeleton/spinner, settings and global stylesheet.
The implementation validation record reports 56 tests, lint, type checking and the
production build passing. Static captures establish visual layout; they do not alone
verify save/reload, conflict handling, preference persistence or keyboard focus return.
The follow-up detector ran once and returned `[]`; it was not rerun and adds no findings.

Unrelated pre-existing documentation drift is not canonized into the visual system or
repaired by this bounded documentation pass.
