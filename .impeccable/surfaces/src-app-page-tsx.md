---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/modules/landing"]
---

# Landing

Scope: `/` for signed-out visitors (signed-in visitors are redirected to `/articles`). Mode: Persuade.

Audience: someone opening a shared link (a CV, a profile, a message) who has never seen LiveDocs. Job: understand in one screen that this is a place to write articles and long-form content with other people, in real time. Action: Create account (primary), Log in (secondary). Proof: a real screenshot of the editor with a real article, a second named collaborator and the Insights panel (`public/landing/editor-showcase.png`, provenance beside it). Constraints: no invented claims (no customers, numbers, pricing, uptime or "free"), no internal vocabulary (Liveblocks, Yjs, snapshots, Neon), high-level copy without gimmicks ("every cursor carries a name" is out), charcoal + Signal Yellow + Inter, one yellow action per view, presence colours never yellow. The footer says it is a portfolio showcase project, without the author's name; social links are placeholders until the user supplies real ones.

Revamp, 24 October 2026: the user supplied a Claude Design HTML (header, hero, steps, footer) and pinned its composition with changes: the real logo; a header identical in gutters, height and nav items to the signed-in app header; hero text left and image right, stacking below `lg`; slight Signal gradients in the hero and along the header; no pill above the headline; four compact steps; no closing call to action; the "rest stays out of your way" band cut.

Memorable moment: the real editor beside the headline, with Daniel's named selection in the text and Insights counting the article.

## Direction contract

THESIS: Let the real product persuade. A plain headline and two sentences sit beside a true screenshot of the editor at work, followed by a compact four-step rail. It refuses illustrated mock-ups, feature-card grids and a repeated closing pitch.

OWN-WORLD: Void canvas; Carbon header and footer with the app's neutral header sheen and a Signal hairline that brightens toward their middles; soft Signal light behind the hero and a halo behind the screenshot; Inter at the app's scale; JetBrains Mono step numerals in round markers; Signal Yellow on the one filled action and on lit step markers and rail; nav items are the app header's own `TopNavLink`.

STORY: The visitor reads what LiveDocs is, sees a real article being written by two people with live Insights, scans four steps (create an account, start an article, invite collaborators, write together), and creates an account or logs in.

FIRST VIEWPORT: Full-width 64px sticky header: logo and wordmark plus "How it works" on the left, Log in and an outline Create account on the right. Left two fifths: a two-line 48px headline, a lead paragraph, primary Create account with an arrow and outline Log in. Right three fifths: the editor screenshot, hairline-ringed with a panel shadow over a Signal halo. Below `lg` the screenshot drops under the text.

FORM: User-pinned composition (their Claude Design HTML, 24 October 2026), so no concept roll ran. Signature interaction: the first time the steps rail enters view, Signal light runs along it from marker to marker; reduced motion lights it at once. seed: none (unavailable)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
