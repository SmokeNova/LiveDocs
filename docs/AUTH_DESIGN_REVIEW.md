# Authentication design review

Updated on 3 October 2026 for the user's requested logo and login/sign-up refinement.
Impeccable finish review: **ship** after resolving the design-document persistence finding.
The broader workspace/editor design is preserved; the shared logo and favicon change everywhere.

## Direction and assets

The existing charcoal/Signal Yellow identity, Inter typography and direct narrow forms remain.
The supplied golden-layers PNG is the canonical logo, centered at 112px above each auth heading.
There is no separate upper-left auth header. Workspace and editor headers render the same asset
at compact sizes. `public/brand/README.md` records the unchanged source, hash and derived favicon.

Fields use 48px height, 16px text, slightly stronger edges, Carbon fill and a quiet focus surface
change. Shared Input/Button defaults are unchanged. The yellow primary action retains its tonal
gradient and gains an auth-only warm shadow beneath the control, a fading hover highlight and
small arrow movement. Reduced-motion classes remove movement and transitions; no entrance
choreography or decorative loop was added. Service errors use a Danger tint, icon and readable
text. Inline errors identify the corresponding fields rather than occupying a generic banner.

Authority: `../../DESIGN.md`, `../src/app/globals.css`, `../.impeccable/design.json`,
`../PRODUCT.md` and `../.impeccable/surfaces/auth.md`. The design docs now record the supplied logo
and the explicitly requested auth hover exception. No unrelated context metadata was migrated.

## Captures and runtime checks

Current screenshots are ignored local review artifacts under `../.impeccable/review/`:

- `login-desktop.jpg` and `signup-desktop.jpg`: 1366 × 900.
- `login-mobile.jpg` and `signup-mobile.jpg`: 390 × 844.
- `login-narrow.jpg` and `signup-narrow.jpg`: 320px viewport; signup intentionally scrolls.
- `login-validation.jpg`, `signup-validation-desktop.jpg` and
  `signup-validation-mobile.jpg`: specific inline errors and visible first-invalid focus.

The finish reviewer inspected the supplied captures and source. No material UI defect was
identified; the one persistence finding was fixed in DESIGN.md and cleared by its verdict pass.
The captures are browser JPEG exports; full-page captures exclude the scrollbar gutter and may
extend below the viewport. Earlier PNGs in this directory belong to the preceding review.

Browser checks confirmed loaded logos, no horizontal overflow at the tested widths, 48px controls,
16px input text, specific validation feedback, aria-invalid/describedby associations, first-invalid
focus, preserved entered values, password visibility and navigation between login/sign-up.
These checks submitted only invalid client forms and did not create accounts in the configured
Neon database. Next.js development indicators in captures are preview chrome.

Measured contrast ratios using the executable tokens:

| Auth text             | Background                   | Ratio   |
| --------------------- | ---------------------------- | ------- |
| Placeholder / Ash     | Carbon input                 | 5.99:1  |
| Secondary / Fog       | Void canvas                  | 8.35:1  |
| Inline error / Danger | Void canvas                  | 5.59:1  |
| Void button label     | Darkest yellow gradient stop | 11.91:1 |

## Functional fixes and verification limits

See AUTH_PR_REVIEW.md for the API/form email-limit regression, field feedback, mobile input zoom
and submission-lock fixes. All 27 auth/account/schema tests, lint, types and production build pass.
Migration/readiness commands passed against an isolated local fixture.

A separate test preview with environment overrides was rejected by automatic approval review.
Service-alert, pending, hover and reduced-motion implementations were checked in source and
compiled CSS; those states were not all captured or exercised in a browser. Backend authentication,
expiry, HTTPS cookies and concurrent rate limiting were tested in isolated PostgreSQL. No remote
Neon migration, deployment or live-database account creation was performed in this follow-up.
