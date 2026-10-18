---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/modules/landing"]
---

# Landing

Scope: `/` for signed-out visitors (signed-in visitors are redirected to `/articles`). Mode: Persuade.

Audience: someone opening a shared link (a CV, a profile, a message) who has never seen LiveDocs. Job: understand in one screen that this is a place to write articles with other people, live, and that sharing is controlled. Action: Create account (primary), Log in (secondary). Proof: the product's own interface at work, drawn in code from the app's tokens: the document sheet, named carets, the share dialog, the public reader and the download menu. Constraints: no invented claims (no customers, numbers, pricing, uptime or "free forever"), never call it a portfolio piece, no internal vocabulary (Liveblocks, Yjs, snapshots, Neon), charcoal + Signal Yellow + Inter exactly as DESIGN.md pins, one yellow action per view, no ambient yellow glow, presence colours never yellow.

Memorable moment: two named carets writing the same paragraph in the hero sheet, and the same sheet carrying every earlier step as the visitor scrolls.

## Direction contract

THESIS: One article, start to finish. The page is the life of a single article, told on one sheet that keeps everything that happened to it. It refuses the category default of a headline over a screenshot with a row of three feature cards.

OWN-WORLD: Void canvas, Carbon chrome, the raised `bg-sheet` document page with hairline edges, Inter at the app's scale (hero 64, section 48, title 40), JetBrains Mono step numerals (01–05), Signal Yellow only on the one filled action and the active step marker, collaborator colours (cyan, coral, lavender) on carets, selections and avatar rings.

STORY: The visitor sees two people writing one paragraph, understands it is live and shared, follows the article through draft, invite, writing together, a public link and a download, then a quiet Carbon band lists four smaller features the steps don't cover (Insights, images, search, notifications) as a hairline definition list, and a short close repeats the action.

FIRST VIEWPORT: Slim header (brand left; Log in, Create account right). Left column: one-line hook at hero scale, two sentences of plain subcopy, Create account (primary) and Log in. Right, larger: the document sheet, titled, with two named carets typing into the same paragraph and an avatar stack in its bar. Under the hook, the 01–05 step rail starts, 01 active. The hero sheet is its own figure; the sticky sheet begins at step 01, so it only ever gains what each step adds.

FORM: Article lifecycle with a persistent, accumulating sheet; position 6 of 7 on the ranked list. Raise from the declined origami-crane challenger: the sheet keeps every earlier step, like a crane keeping every earlier crease: title, invited people and the second writer's lines stay as later steps add the link and the downloads. Signature interaction: on desktop the sheet sticks beside the steps and changes state as each step enters view; live typing in the hero, all motion off under reduced motion. seed: none (unavailable)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
