# LiveDocs

A collaborative article editor in development, with private and shared writing, public reading and durable documents.

> **Current phase: realtime collaboration.** Accounts, preferences and UUID articles persist in
> Postgres. Owners and Editors write together through the realtime server (Yjs) with named carets
> and presence. Lists, search, public reading and downloads use a validated Postgres snapshot.
> Sharing supports email invitations, Viewer and Editor grants, and notifications.

- **Technical plan:** `../IMPLEMENTATION_PLAN.md`
- **Visual system:** `../DESIGN.md`
- **Session handoff:** `../SESSION_HANDOFF.md` (the older `CURRENT_STATE.md` is historical)
- **Current implementation scope:** [Articles plan](docs/ARTICLES_IMPLEMENTATION_PLAN.md)
- **Article API and storage:** [Articles setup](docs/ARTICLES_SETUP.md)
- **Sharing and public access:** [Sharing setup](docs/SHARING_SETUP.md), and [implementation contract](docs/SHARING_IMPLEMENTATION_PLAN.md).
- **Realtime collaboration:** [Realtime setup](docs/REALTIME_SETUP.md).
- **Images and downloads:** [Media setup](docs/MEDIA_SETUP.md).
- **Database and Vercel setup:** [Authentication setup](docs/AUTH_SETUP.md)
- **Account emails and recovery:** [Email setup](docs/EMAIL_SETUP.md).
- **Maintenance mode:** [Maintenance setup](docs/MAINTENANCE_SETUP.md).

---

## Table of contents

1. [Getting started](#getting-started)
2. [Project status](#project-status)
3. [Tech stack](#tech-stack)
4. [Folder architecture](#folder-architecture)
5. [Styling rules](#styling-rules)
6. [Design tokens](#design-tokens)
7. [Component rules](#component-rules)
8. [Frontend engineering rules](#frontend-engineering-rules)
9. [Accessibility rules](#accessibility-rules)
10. [Git workflow](#git-workflow)
11. [Scripts](#scripts)

---

## Getting started

```bash
# Migration draft: build and copy the tarballs listed in docs/REALTIME_SETUP.md first.
pnpm install     # also installs the Husky hooks via `prepare`
pnpm dev         # http://localhost:3000
```

`pnpm` is the package manager for this repo (`packageManager` is pinned in `package.json`). Do not
add an `npm` or `yarn` lockfile.

Use Node.js 24. Copy `.env.example` to `.env.local`, fill in your Neon URLs and auth settings, then
run `pnpm db:migrate` and `pnpm db:check`. Full setup and environment instructions are in
[AUTH_SETUP.md](docs/AUTH_SETUP.md). Builds do not require database credentials; authentication
and authenticated pages do.

---

## Project status

### Built

| Area              | What exists                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Design tokens     | Complete Tailwind v4 `@theme` for colour, type, radii, elevation, motion and presence                                          |
| Common components | shadcn/Base UI primitives restyled onto LiveDocs tokens, plus LiveDocs-native primitives                                       |
| App shell         | Top bar, primary nav, account menu, real article search/create palette and toasts                                              |
| Articles list     | Owned and shared UUID articles, People avatars, URL filters/search/sorting, server pagination and confirmed delete             |
| Editor            | Live Yjs document on the realtime server, named carets and avatars, title saves and server-pulled Postgres snapshots           |
| Insights          | Length, structure, outline with current-section tracking and details; desktop rail, tablet/phone sheet                         |
| Sharing           | Owner-managed Viewer/Editor grants, invitations that activate on email verification, email status and a notification inbox     |
| Public reading    | Anonymous UUID link, read-only prose/Insights and owner-controlled TXT, Markdown and HTML downloads                            |
| Images            | Cloudinary uploads (toolbar, paste, drop) with previews, limits and cleanup; images from other articles are copied in          |
| Settings          | Profile photo, name, spellcheck, password change and password-confirmed account deletion; email change explained in place      |
| Authentication    | Login/sign-up/sign-out, verification OTP, password recovery, Argon2id credentials and database sessions; email slice validated |
| Account data      | Real name, email and photo in the account menu, avatars and People; persisted name and spellcheck                              |
| Database          | Neon-compatible Postgres pool, Drizzle schema/migrations, validation and connection check scripts                              |
| Errors            | In-app `StatusScreen` for no access and access ended; `BrandedStatusPage` (large logo) for 404, errors and dead public links   |
| Landing page      | `/` for signed-out visitors: hero beside a real editor screenshot, four steps, footer; signed-in visitors go to `/articles`    |
| Maintenance mode  | A Redis flag redirects every page to `/maintenance`, refuses APIs with 503 and moves open tabs over within about 30 seconds    |

### Deliberately not built yet

Publishing, imports, PDF export, comments and OAuth. Account verification
and password recovery are implemented and validated; see the email review. Comments and synthetic
collaboration remain removed; a real sharing notification inbox is now implemented.
Email changes are visibly unavailable in settings. Profile photos, password changes and account
deletion are built; see [Authentication setup](docs/AUTH_SETUP.md) and [Media setup](docs/MEDIA_SETUP.md).
The editor has one page width; the old Comfortable/Wide preference was removed.

### Known follow-ups

- **Toasts are our own, not `sonner`.** `modules/shell` owns them: `notify()` in
  `state/workspace-chrome.tsx`, the queue in `utils/toast-queue.ts` (tested), and the yellow-seal
  card in `components/toast-viewport.tsx`. Where they're used, and where they deliberately aren't, is
  in `../TOAST_PLAN.md`. The public `/view` reader has no workspace chrome and keeps its banner.
- **Snapshots lag the live document slightly.** The Postgres copy can trail live edits by about ten seconds.
  See the realtime setup for revocation and snapshot behavior.

---

## Tech stack

| Layer         | Choice                                      | Notes                                                 |
| ------------- | ------------------------------------------- | ----------------------------------------------------- |
| Framework     | Next.js 16 (App Router) + TypeScript strict | Turbopack build                                       |
| Styling       | Tailwind CSS v4                             | CSS-first config, no `tailwind.config.js`             |
| Primitives    | shadcn/ui on Base UI                        | Copied into `src/common-components/ui`, owned         |
| Icons         | `lucide-react`                              | Import icons directly, never a barrel re-export       |
| Class merging | `clsx` + `tailwind-merge` (`cn()`)          | `src/lib/utils.ts`                                    |
| Variants      | `class-variance-authority`                  | One `cva()` per component, colocated                  |
| Editor        | Tiptap 3 + @realtime (Yjs)                  | Live CRDT document, validated Postgres snapshots      |
| Client data   | TanStack Query 5                            | Account-scoped article query cache                    |
| Auth          | Better Auth 1.7.7 + Argon2id                | Email/password, database sessions                     |
| Database      | Neon Postgres + Drizzle + node-postgres     | Transaction-capable pool, explicit migrations         |
| Validation    | Zod 4 + shared Tiptap schema                | Configuration, account/article input, document safety |
| Tests         | Vitest + PGlite                             | Migrations, auth, ownership, CRUD and save sequencing |
| Prose         | `@tailwindcss/typography`                   | Styles Tiptap and rendered article HTML               |
| Animation     | `tw-animate-css`                            | Enter/exit utilities for Base UI popups               |
| Quality gates | ESLint, Prettier, Husky, commitlint         | Enforced pre-commit                                   |

**Deferred by design** (see the implementation plan): Zustand,
Playwright. Resend now provides account emails and Cloudinary stores uploaded images; see the setup docs above.

---

## Folder architecture

The repo follows a **module (feature) architecture**: routes stay thin, and everything a feature
owns lives together. Nothing goes into a global `components/` bucket.

```text
src/
├─ app/                            # ROUTES ONLY — thin shells that compose modules
│  ├─ layout.tsx                   # fonts, metadata, <html>/<body>
│  ├─ globals.css                  # the entire design-token system
│  ├─ not-found.tsx
│  ├─ page.tsx                     # landing page (signed-in visitors are sent to /articles)
│  ├─ maintenance/page.tsx         # shown everywhere while maintenance mode is on
│  └─ (workspace)/                 # signed-in screens: one chrome, header and query cache
│     ├─ layout.tsx                # WorkspaceChrome, skip link and app header, mounted once
│     ├─ (app)/                    # centred pages that scroll with the window
│     │  ├─ layout.tsx
│     │  ├─ articles/page.tsx
│     │  └─ settings/page.tsx
│     └─ (editor)/                 # full-height article workspace
│        ├─ layout.tsx             # marks its <main> so the frame fits the viewport
│        └─ articles/[articleId]/page.tsx
│
├─ common-components/              # SHARED across ≥2 modules. No feature knowledge.
│  ├─ ui/                          # shadcn primitives + LiveDocs primitives
│  ├─ brand/                       # brand mark
│  ├─ navigation/                  # top-bar nav link shared by the app and landing headers
│  ├─ feedback/                    # empty states
│  └─ a11y/                        # skip link
│
├─ modules/                        # ONE FOLDER PER FEATURE
│  ├─ shell/                       # top bar, palette, account, toasts
│  ├─ articles/                    # CRUD service/repository, APIs, list and query provider
│  ├─ editor/                      # document schema, save queue, toolbar and insights
│  ├─ settings/                    # profile, preferences, danger zone
│  ├─ landing/                     # the signed-out landing page: header, hero, steps, footer
│  ├─ maintenance/                 # maintenance flag, routing decisions, watcher and screen
│  └─ collaboration/               # presence: avatars, rings, carets, live badges
│
└─ lib/                            # framework-agnostic helpers (cn, Intl formatting)
```

### Module layout

The auth module owns form UI, configuration and password policy. The account module owns profile
queries, validation and authenticated mutations, plus account deletion (`data/account-deletion.ts`),
which Better Auth's `deleteUser` runs before it removes the user row. `src/server/` holds environment access, the
database singleton and session guards; runtime entry points use `import "server-only"`. Schema
declarations and pure configuration/repository factories are also exercised by Node integration
tests. They contain no secrets and are imported into runtime code only through server entry points.
Never import database/password/configuration factories into client components. The client auth
SDK is `src/lib/auth-client.ts`.

`src/proxy.ts` runs on every page and API request. It applies maintenance mode first (see the
maintenance setup), then makes early redirects from cookie presence alone: `/` to `/articles` for
people with a session, and protected pages to `/login` for people without. Every protected page and account
mutation also validates the database session. A cookie-presence check never authorizes data access.
Better Auth owns identity/session tables; preferences live in `user_profile`. Article metadata
and JSON document rows are separate and commit atomically. The central sharing resolver authorizes
owners and active account grants; public transports return only the approved read projection.
Article HTTP handlers validate sessions and write origins independently of page guards.

Every module uses the same internal shape. Create a subfolder only when it earns its place.

```text
modules/<feature>/
├─ components/    # presentation, one component per file
├─ state/         # React context / hooks scoped to the feature
├─ data/          # API clients, repositories, services and server actions
├─ utils/         # pure functions (filtering, sorting, derivation)
├─ constants.ts   # feature constants
└─ types.ts       # the feature's public domain types
```

### Import rules

1. **Routes import modules. Modules never import routes.**
2. **`common-components/` never imports from `modules/`.** If a component needs feature knowledge,
   it belongs in that feature.
3. **Cross-module imports go through the module's `types.ts`, `data/` or `components/`** — never
   into another module's private state. The shared workspace context exposes navigation/save
   guards to its consumers. Article validation deliberately shares the editor's pure extension,
   URL and statistics utilities so stored documents match the client schema. Account identity
   always comes from the authenticated account provider.
4. **Always import by path alias `@/…`**, never `../../..` across module boundaries. Relative
   imports are for files inside the same module.
5. **No barrel files.** Import the file you need (`@/common-components/ui/button`). Barrels defeat
   tree-shaking and widen the module trace.

### Naming

- Files and folders: `kebab-case.tsx`
- Components: `PascalCase`, named exports (`export { Button }`), no default exports except
  `app/**` route files, which Next.js requires to be default.
- Types: `PascalCase`; constants: `SCREAMING_SNAKE_CASE`.

---

## Styling rules

**Tailwind, and only Tailwind.**

1. **No SCSS. Ever.** No `.scss`, no preprocessor, no CSS modules.
2. **Plain CSS is capped at one file:** `src/app/globals.css`. It holds the token definitions, the
   `@layer base` resets the system genuinely needs (selection, focus ring, scrollbar, font
   features) and the `prose-livedocs` utility. No component may add global CSS.
3. **No `style` attributes for rules.** The one permitted use is passing a _value_ the class system
   cannot know at build time — e.g. a data-driven progress width — and even then the value is
   handed to CSS as a custom property so the utility stays in Tailwind:

   ```tsx
   <span style={{ "--fill": `${percentage}%` }} className="w-(--fill) bg-(--presence)" />
   ```

4. **Never build class names by string concatenation.** Tailwind scans source text; `w-[${n}%]`
   produces no CSS. Map to static classes or use the custom-property escape hatch above.
5. **Compose with `cn()`.** Conditional classes go through `cn()` so `tailwind-merge` resolves
   conflicts predictably.
6. **Variants live in `cva()`**, colocated with the component. Long class lists are written as
   string arrays, one concern per line.
7. **Never use raw hex values in markup.** If a colour is not in the theme, it does not exist yet —
   add the token first.
8. **Never `transition: all`.** List the properties: `transition-[background,box-shadow]`.
9. **Arbitrary values are a last resort**, and are acceptable only for one-off geometry the scale
   genuinely does not cover (`h-[18px]`, `top-[20vh]`).

---

## Design tokens

### Where a token goes

This is the researched Tailwind v4 convention and the rule for this repo:

| Kind of token                                                           | Where           | Why                                   |
| ----------------------------------------------------------------------- | --------------- | ------------------------------------- |
| Needs a utility class (colour, type, radius, shadow, easing, animation) | `@theme { … }`  | Generates utilities **and** CSS vars  |
| Referencing another variable (e.g. `next/font`)                         | `@theme inline` | Resolves the value instead of the ref |
| Consumed as a raw value only (layout sizes, durations, alpha layers)    | `:root { … }`   | No utility needed; used via `w-(--x)` |

### Colour

Charcoal neutrals (`void → paper`), a warm Signal Yellow ramp, four semantic colours,
and eight yellow-free presence colours. Full values in `globals.css`. The visual identity was
revised on 3 October 2026; the existing layout and functionality are preserved.

**Alpha is an opacity modifier, not a token.** The design system's tints map one-to-one:

| Design token        | Write this       |
| ------------------- | ---------------- |
| Signal tint 8%      | `bg-signal/8`    |
| Signal tint 12%     | `bg-signal/12`   |
| Signal tint 16%     | `bg-signal/16`   |
| Signal tint 24%     | `bg-signal/24`   |
| Signal tint 40%     | `bg-signal/40`   |
| `--layer-subtle`    | `bg-white/2`     |
| `--layer-hover`     | `bg-white/4`     |
| `--layer-pill`      | `bg-white/5`     |
| `--layer-active`    | `bg-white/7`     |
| `--border-hairline` | `border-white/8` |

**Colour laws** (from `DESIGN.md`):

- Signal Yellow (`signal`, `#f2d94e`) carries primary actions, focus and active state.
  Filled yellow controls use `text-void`, never white labels.
- Yellow text uses `signal-bright`, `signal-tint` or `signal-pale` on dark surfaces.
- One primary yellow action per view. Other actions use `accent-ghost`, `outline` or `subtle`.
- Tonal gradients stay local: filled controls, selected states and neutral chrome sheens.
  The opaque workspace header uses deeper Carbon beneath a neutral glossy sheen. The global
  search strip has the requested yellow glow; auth actions retain their warm hover shadow.
  Other controls use neutral depth. No large ambient gradients or gradient text. The Insights
  length card and toned status-screen/notification icon tiles carry small local Signal washes
  (requested on 17 October 2026). The landing page alone adds soft Signal light behind its hero
  and screenshot and a Signal hairline along its header and footer edges (`bg-landing-glow`,
  `bg-landing-halo`, `bg-signal-rule`; requested on 24 October 2026).
- **Presence colours are yellow-free** and never fill a button. Collaborator carets, selections
  and live avatar rings use their stable presence colour and a visible name.
- Presence colour is set through a static class that assigns `--presence`
  (`PRESENCE_COLOR_CLASS`), so dynamic per-user colour still stays inside Tailwind.

### Type

Sizes carry their own line-height and tracking via v4's paired modifiers, so one utility sets all
three:

```
text-micro 10 · text-label 11 · text-meta 12 · text-caption 13 · text-ui 14 · text-body-sm 15
text-body 16 · text-body-lg 17 · text-lead 18 · text-subheading 21 · text-heading 24
text-heading-lg 26 · text-heading-xl 32 · text-title 40 · text-section 48 · text-hero 64
```

Weights stop at 590: `font-light` 300 · `font-normal` 400 · `font-medium` 510 · `font-strong` 590.
**Nothing in this product is bold.** Two faces only — Inter and JetBrains Mono, loaded through
`next/font`.

The canonical logo is the user-supplied golden-layers PNG at `public/brand/livedocs-logo.png`,
rendered through `common-components/brand/brand-mark.tsx` in auth, workspace and editor chrome.
The browser favicon is derived from the same asset; provenance is in `public/brand/README.md`.
Login and sign-up center a larger mark directly above their headings and use 48px controls with
16px input text. Shared controls now use 36px default buttons, 40px large buttons and 8px input corners; compact
editor toolbar sizes remain available. The workspace refinements are recorded in
[WORKSPACE_DESIGN_REVIEW.md](docs/WORKSPACE_DESIGN_REVIEW.md).

### Spacing

Tailwind v4's single `--spacing` base of 4px is used as-is, so the design's 4/8/12/16/… scale maps
directly onto the standard steps (`p-1` = 4px, `p-4` = 16px, `p-6` = 24px, `p-12` = 48px).

> **Deviation from `DESIGN.md` §17.1, on purpose.** The design doc lists explicit `--spacing-4:
4px`-style tokens. Registering those in `@theme` would redefine `p-4` to mean 4px and break every
> Tailwind convention. The 4px base unit is preserved; only the token shape changed.

### Radii

The design vocabulary already matches Tailwind's default names, so those are kept and restated in
`@theme` so they cannot drift:

`rounded-xs` 2 · `rounded-sm` 4 · `rounded-md` 6 · `rounded-lg` 8 · `rounded-xl` 12 ·
`rounded-2xl` 14 · `rounded-full`

### Elevation

Borders first: `shadow-hairline` (`inset 0 0 0 1px graphite`) is the default card edge. Real
shadows are reserved for layers that genuinely float — `shadow-xl` (dialogs), `shadow-menu`
(dropdowns), `shadow-panel` (popovers), `shadow-palette` (⌘K). The control shadows — `shadow-action`,
`shadow-action-hover`, `shadow-selected`, `shadow-accent-ghost`, `shadow-brand`, `shadow-count` —
belong to the action and selection language only. `shadow-header` gives opaque sticky chrome
a short neutral lift; `shadow-search` / `shadow-search-focus` are confined to global search.

> Shadow tokens are deliberately **not** named after colours (`shadow-action`, not
> `shadow-signal`), because `shadow-<colour>` is Tailwind's shadow-_colour_ syntax and the two
> would collide.

### Motion

Durations live in `:root` and are consumed as `duration-(--duration-fast)`:
`--duration-instant` 80ms · `--duration-fast` 140ms · `--duration-base` 220ms · `--duration-slow`
400ms. Easing is `ease-(--ease-out)` for enters and `ease-(--ease-in-out)` for position changes.
Decorative motion must degrade under `prefers-reduced-motion` (`motion-reduce:animate-none`).

### Layout

`--page-max-width` 1280 · `--prose-measure` 680 · `--rail-width` 340 · `--topbar-height` 64 ·
`--workspace-topbar-height` 64 · `--toolbar-height` 44, used as `max-w-(--page-max-width)`, `w-(--rail-width)`, etc.

---

The shared 64px app header spans the viewport on articles, editor and settings, with 20px phone /
24px desktop side padding. The main content keeps its existing gutters. The editor has no second
bar: it portals into the shared header (`HeaderSlot`, `modules/shell`) its centred title with a
rename popover and a save-state/role line, plus live avatars, a Download menu (TXT, Markdown, HTML), Insights and Share. Search
shrinks to an icon there; phones fold Insights, Download, search and "Here now" into a ⋯ menu.
Below it, a left-aligned 44px toolbar (text-style menu with previews and shortcuts, tooltips, link
and image popovers, live word count) sits over a darker canvas that holds a raised document page
(`bg-sheet`, `--sheet-width`). Inside the document, writers get three
contextual controls (`@tiptap/react/menus`, mounted on `document.body` so prose styles never reach
them): a link bar under the link the cursor is in (address, open, copy, edit in place, remove;
Ctrl/⌘-click opens a link from the text), a table bar above the table (rows, columns, header row,
delete), and remove/alt-text actions in a column just right of each image (inside its top-right
corner on phones), shown on hover, focus or selection. Viewers get none of them. Insights is a 340px rail on desktop, a right
sheet on tablets and a bottom sheet on phones. Full-area states (no access, access ended, not
found, failed to load) use the shared `StatusScreen`.

The article table always shows Article, date and action columns. Access appears at 640px and
People at 768px; phone rows show access under their titles. Date labels and values show Created
for created sorting and Updated otherwise. Title/date column headers reverse the active direction;
the criterion menu closes on selection, with no separate direction control. List/settings loading
keeps structure, labels and controls visible and shimmers only dynamic data with subtle yellow.
Initial editor API and bundle loading use a centered yellow spinner below the app header.
Global search keeps its glowing input strip
12px apart from its results, supports arrow-key selection, and restores focus on dismissal.
Register custom image tokens in `src/lib/utils.ts` so `cn` preserves their solid background.

## Component rules

### `common-components/` vs `modules/*/components/`

A component belongs in `common-components/` **only** when it is used by two or more modules and
knows nothing about any feature's domain. Everything else lives in its module. When in doubt, start
inside the module and promote later — promotion is cheap, un-sharing is not.

### shadcn

- Primitives are added with the CLI and then **restyled onto LiveDocs tokens in place**. We own the
  files.
- `components.json` points `ui` at `@/common-components/ui`, so `pnpm dlx shadcn@latest add …`
  keeps working and lands in the right folder.
- `globals.css` carries a **semantic bridge** (`--primary`, `--border`, `--ring`, …) mapping
  shadcn's names onto LiveDocs tokens. Never author markup against the bridge names — use the
  LiveDocs tokens (`bg-signal`, `border-graphite`). The bridge exists so newly added primitives are
  on-brand from the moment they land.
- Unused primitives are deleted, not kept "just in case".

### Buttons

`variant`: `primary` (the one yellow action) · `accent-ghost` · `outline` · `subtle` ·
`destructive` · `destructive-outline` · `link`.
`size`: `xs` · `sm` · `default` · `lg` · `icon` · `icon-sm` · `icon-xs` · `icon-toolbar`.

`icon-toolbar` (28×28) is the only sub-32px target in the system and is confined to the editor
toolbar, per the design spec.

---

## Frontend engineering rules

Derived from the Vercel React/Next.js performance guidelines installed in `.agents/skills/`.

1. **Server Components by default.** `"use client"` goes on the smallest component that genuinely
   needs interactivity — not on a page or a layout wrapper.
2. **No barrel imports.** Import modules directly so the bundle and the trace stay narrow.
3. **Derive during render, never in an effect.** Filtering, sorting and counting happen in
   `useMemo` over props/state.
4. **One pass, not five.** Chained `filter().map().filter()` over the same list is combined
   (`queryArticles` is the reference implementation).
5. **Stable callbacks.** `useCallback` with functional `setState` so children do not re-render on
   every parent update.
6. **Effects clean up after themselves** — every listener and timer is torn down.
7. **`ternary`, not `&&`, for conditional rendering** (`{x ? <A /> : null}`) so a falsy number can
   never leak into the DOM.
8. **Components are never defined inside components.**
9. **Hydration-safe by construction.** No `Date.now()` at module scope or in render; article lists
   return an `asOf` timestamp shared by server and client. Each fresh query advances that clock.
10. **Types are explicit at module boundaries.** Every module exports its domain types from
    `types.ts`; components take typed props, never `any`.

---

## Accessibility rules

Checked against the Vercel Web Interface Guidelines.

- Every icon-only control has an `aria-label` matching its tooltip.
- `<button>` for actions, `<a>`/`<Link>` for navigation. Article titles remain real links so
  Cmd-click and middle-click work, while row actions keep distinct targets.
- Focus is never removed. The global `:focus-visible` ring is yellow at 65% with an inner void ring
  so it reads on any surface.
- Toggles expose state with `aria-pressed`; tabs and menus come from Base UI with correct roles.
- Async regions (the inbox) are `aria-live="polite"`. Toasts are read from two always-present
  screen-reader regions: `role="status"` for success and info, `role="alert"` for errors. The
  visible stack isn't live itself, so nothing is read twice.
- Inputs carry `autocomplete`, a correct `type`, and `spellCheck={false}` on emails and search.
- Colour never carries meaning alone: presence has a name flag, semantic states have an icon and a
  label, roles are spelled out.
- Text containers truncate or clamp; flex children get `min-w-0`.
- Typography uses real characters: `…`, curly quotes, and non-breaking spaces in shortcuts
  (`⌘&nbsp;K`).
- Targets are ≥32×32 in the shell; the 28×28 toolbar buttons are the single documented exception.
- Reduced motion is honoured globally and per-animation.

---

## Git workflow

### Branches

Enforced by `.husky/pre-commit`:

```
<type>/<kebab-case-description>
```

Allowed types: `feat` · `fix` · `chore` · `docs` · `style` · `refactor` · `perf` · `test` ·
`build` · `ci` · `revert`.

Example: `feat/articles-list-empty-state`. Only `main` is exempt. **Never commit directly to
`main`** — open a pull request.

### Commits

Conventional Commits, enforced by `.husky/commit-msg` via `commitlint.config.js` with the same type
list:

```
feat(editor): add comment thread resolve toggle
```

### Pre-commit

`lint-staged` runs `eslint --max-warnings=0 --fix` then `prettier --write` on staged
TypeScript, and `prettier --write` on everything else. A commit that cannot lint clean does not
land.

### Pull request checks

`.github/workflows/ci.yml` runs on every pull request into `main`: a type check, lint and the
tests, on Node 24 with the pnpm version from `packageManager`. It needs no secrets. It does not
build or deploy; after merge, Vercel builds and deploys, and a failed build doesn't deploy.

The type check runs `pnpm exec next typegen` before `pnpm typecheck`. `next-env.d.ts` and
`.next/types` are git-ignored, and pages and routes use the generated `PageProps`, `LayoutProps`
and `RouteContext` types, so `tsc` fails on a fresh checkout without them. Run the same pair
locally if `tsc` complains about those names.

---

## Scripts

`pnpm test` runs Vitest unit tests and migration-backed PostgreSQL integration tests with PGlite.
The current suite has 179 tests across twenty files, including profile photos, snapshot validation against the editor schema, maintenance mode, account deletion, image uploads and their placeholders, export formats, the toast queue, auth/OTP/recovery, session boundaries,
safe auth logging, mail budgets, article CRUD/isolation, sharing/claim/invitation email/download contracts,
save queues, validation and UI class merging. Automated auth
tests use a recording sender and do not send real emails or require a Resend key. Browser checks
are documented separately in the email review.

| Script               | What it does                                       |
| -------------------- | -------------------------------------------------- |
| `pnpm dev`           | Dev server                                         |
| `pnpm build`         | Production build (type-checks as part of it)       |
| `pnpm start`         | Serve the production build                         |
| `pnpm lint`          | ESLint                                             |
| `pnpm lint:fix`      | ESLint with `--fix`                                |
| `pnpm typecheck`     | `tsc --noEmit`                                     |
| `pnpm format`        | Prettier write                                     |
| `pnpm format:check`  | Prettier check                                     |
| `pnpm test`          | Unit and PostgreSQL integration tests              |
| `pnpm auth:generate` | Regenerate Better Auth's Drizzle declarations      |
| `pnpm db:generate`   | Generate committed SQL migrations offline          |
| `pnpm db:migrate`    | Apply migrations using the direct Neon URL         |
| `pnpm db:check`      | Check runtime configuration, connection and tables |
