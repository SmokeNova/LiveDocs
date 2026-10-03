# Editor and settings design refinement

This ordinary Impeccable Operate refinement preserves the incumbent visual system in
`../../DESIGN.md`: Inter, JetBrains Mono, charcoal surfaces, Signal Yellow, the supplied
golden layered logo, restrained controls and hairline structure. The editor and settings
surface contracts remain in `.impeccable/surfaces/editor.md` and `settings.md`. No new
visual world, font, palette or global component recipe was introduced by this pass.

## Comparison with the incumbent

- The editor retains its contextual 64px header, 44px toolbar and generous writing column.
  Its title uses the existing 40px role on desktop and 32px role on phones. The desktop
  340px Insights rail becomes a dismissible dialog below 1024px. At 390px and 320px,
  the title and article metadata wrap while the toolbar scrolls locally.
- Insights uses the document's actual word, character, paragraph, heading, link, code
  block and image counts, estimated reading time, and navigable heading outline. Its
  quiet neutral rows replace synthetic activity and the former Contributions chart.
- Settings keeps Carbon containers and shared controls. Desktop section navigation
  sits beside aligned 44px profile fields; phone section links run horizontally above
  stacked fields. The spellcheck switch and 680px/760px width choices use yellow only
  for checked state. The sticky Reset/Save footer communicates pending or saved state.
- Private UUID articles and revisioned Tiptap persistence now support the editor's save
  labels. Comments, commenter role, demo inbox/sharing and synthetic collaborators are
  removed from active screens. Named presence primitives retain their established
  colors for later realtime. Photo, email-change and account-deletion limitations are
  stated in settings rather than simulated by demo controls.

## Evidence and limits

The documenter inspected `src/app/globals.css`, editor header/rail/Insights components,
rich-text editor and save-queue sources, settings, `PRODUCT.md`, both surface contracts,
the reconciled parent `DESIGN.md` and `.impeccable/design.json`. Local visual comparison
used all eight captures in `.impeccable/review/`: `editor-desktop.jpg`,
`editor-mobile.jpg`, `editor-320.jpg`, `editor-mobile-insights.jpg`,
`settings-desktop-viewport.jpg`, `settings-mobile-viewport.jpg`,
`settings-mobile-writing.jpg` and `settings-320.jpg`.

The captures show the incumbent palette, type hierarchy and component shapes carried
through the desktop, phone and 320px layouts. The mobile Insights view provides a
separate readable structure panel; settings width choices stack and the save footer
remains visible. Some captures include Next.js development indicators, and JPEG
softness limits fine text assessment. Static images do not independently verify
keyboard focus return, save/reload, conflict handling or preference persistence; those
functional checks belong to the implementation validation record.

The independent finish reviewer reported that visual fidelity matched/adapted the
incumbent system and requested one documentation correction: reconcile the current
private-article scope with historical demo descriptions. The parent `DESIGN.md` was
minimally reconciled and the sidecar's stale fixture, Contributions and removed-surface
narrative was updated. Its token metadata, component previews and confirmed identity
were preserved. `.impeccable/review/detector.json` is an empty detector array; it adds
no findings and does not replace visual review.

No development indicator, screenshot softness or unrelated pre-existing documentation
drift was canonized into the visual system or repaired as part of this bounded pass.
