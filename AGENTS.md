# Agent Instructions

## Confidence Before Execution

For every task, do not begin implementation until you have at least **95% confidence** that you understand the request, expected behavior, constraints, and relevant project context.

If anything important is unclear, **ask questions until you reach that level of confidence**. Do not make significant assumptions when clarification is possible.

For small or straightforward tasks, ask only the necessary questions and proceed.

For complex, multi-step, architectural, or potentially risky tasks, you may first create a concise implementation plan before making changes.

## Skills First

This project may contain installed skills and instructions for technologies used in the codebase, including areas such as:

- Vercel
- Frontend / UI best practices
- Better Auth
- Next.js
- TypeScript
- Databases and backend tooling
- Testing
- Other project-specific technologies

**Before writing or modifying code, quickly inspect the available skills and determine whether any are relevant to the task.**

If a relevant skill exists, read and follow it before implementation.

Prefer project-specific skills and conventions over generic assumptions.

## General Behavior

- Understand existing code before changing it.
- Follow the project's established patterns and architecture.
- Avoid unnecessary rewrites or unrelated changes.
- Prefer simple, maintainable solutions.
- Preserve existing functionality unless the task explicitly requires changing it.
- Verify your work after implementation whenever practical.

## Project Conventions

`docs/CONVENTIONS.md` is the source of truth for architecture, styling and git rules. Read it before writing
code.

- Feature-module architecture: `src/modules/<feature>/{components,state,data,utils,types.ts}`.
  Shared primitives in `src/common-components/` (shadcn output goes in `common-components/ui`).
- Tailwind CSS v4 only — no SCSS, no CSS modules, and `src/app/globals.css` is the only plain CSS
  file. Design tokens live in `@theme` / `:root` there; never hardcode hex values in markup.
- No barrel files; import directly via the `@/` alias.
- Branch names and commit messages are enforced by Husky (`<type>/<description>` and Conventional
  Commits). Never commit to `main`.
- LiveDocs is a deployed full-stack app: Better Auth, Neon + Drizzle, Liveblocks, Resend, Cloudinary
  and Upstash. Server-only code lives in `src/server/`; each service's setup is in its
  `docs/*_SETUP.md`.

## Keep Docs Current

After any change, update the docs it affects in the same PR: `README.md`, `docs/CONVENTIONS.md`, the relevant
`docs/*_SETUP.md`, and `docs/MANUAL_TEST_PLAN.md` (add or change test cases for new or changed
behaviour). If a local `../SESSION_HANDOFF.md` exists next to the repository, also record there
what changed, what was verified and what's next.
