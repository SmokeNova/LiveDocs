# Project Execution Guidelines

Before executing any development task, ensure you have at least **95% confidence and understanding** of what needs to be done.

If the requirements, behavior, constraints, or expected result are unclear, **ask questions until sufficient confidence is reached before beginning implementation**.

For simple tasks, keep this process lightweight and proceed once the requirements are clear.

For complex tasks, you may automatically create a short plan covering the important implementation steps before writing code.

## Use Installed Skills

This project includes technology-specific skills and guidance that may cover:

- Vercel and deployment
- Frontend best practices
- Better Auth
- Next.js and related tooling
- Backend and database technologies
- Other frameworks, libraries, and services installed in the project

Before writing code, **quickly check the available skills** to see whether a relevant skill exists.

When a relevant skill is available:

1. Read it before implementation.
2. Follow its recommendations and constraints.
3. Prefer it over generic conventions when they conflict.

Do not ignore available project-specific guidance when working with the technology it covers.

## Project Conventions (non-negotiable)

`docs/CONVENTIONS.md` is the source of truth for this repo's architecture and styling rules. Read it before
writing code. In particular:

- **Folder architecture** — routes in `src/app` stay thin; features live in `src/modules/<feature>/`
  with `components/`, `state/`, `data/`, `utils/`, `types.ts`. Shared, feature-agnostic components
  live in `src/common-components/` (shadcn primitives go in `src/common-components/ui`, never a
  default `components/ui`). No barrel files. Import via the `@/` alias.
- **Styling** — Tailwind CSS v4 only. No SCSS. The only plain CSS in the project is
  `src/app/globals.css`. No `style` attributes for rules; the one exception is passing a
  data-driven _value_ as a custom property. Never build class names by string concatenation.
- **Tokens** — `@theme` for anything that needs a utility class, `:root` for raw values. Never use
  raw hex in markup; add a token first.
- **Git** — branches are `<type>/<description>`, commits are Conventional Commits (both enforced by
  Husky). Never commit to `main`; open a PR.
- **Server code** — LiveDocs is a deployed full-stack app: Better Auth, Neon + Drizzle, Liveblocks,
  Resend, Cloudinary and Upstash. Server-only code lives in `src/server/`; each service's setup is
  in its `docs/*_SETUP.md`.

## Keep Docs Current

After any change, update the docs it affects in the same PR: `README.md`, `docs/CONVENTIONS.md`, the relevant
`docs/*_SETUP.md`, and `docs/MANUAL_TEST_PLAN.md` (add or change test cases for new or changed
behaviour). If a local `../SESSION_HANDOFF.md` exists next to the repository, also record there
what changed, what was verified and what's next.
