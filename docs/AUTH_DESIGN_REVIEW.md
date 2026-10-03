# Authentication design review

Reviewed on 3 October 2026 as an ordinary extension of the established LiveDocs visual system. The finish reviewer reported **ship**, with no material findings. This document records the comparison; it does not define new design tokens or replace the visual authority.

## Evidence and authority

- Visual authority: `../../DESIGN.md`, with executable tokens in `../src/app/globals.css` and the existing `../.impeccable/design.json` sidecar.
- Product scope: `../PRODUCT.md`, `../README.md` and `../.impeccable/surfaces/auth.md`.
- Reviewed source: authentication layout/form, shared input/button primitives, settings page and account menu.
- Reviewed captures: `../.impeccable/review/login-desktop.png`, `login-mobile.png`, `signup-desktop.png`, `signup-mobile.png`, `settings-desktop.png` and `settings-mobile.png`.

## Comparison with the incumbent system

Login and registration preserve the Void canvas, Inter typography, readable neutral hierarchy, subtle input edges and modest corners. Each form has one full-width Signal Yellow primary action with a dark label and the existing small tonal gradient. The password visibility action stays neutral; the account-switch link uses the quiet yellow text treatment. The compact existing brand mark is retained. No new decorative image, font, palette or visual-world change is introduced.

The form follows the surface brief: wordmark, heading, supporting sentence, labeled fields, primary action and account-switch link. The desktop form has a narrow centered measure; mobile retains the same reading order with comfortable gutters. The form sits directly on the canvas without adding a large card or floating shadow.

Settings retains Carbon panels, hairline edges, restrained headings and the existing input, switch and menu vocabulary. The profile fields stack on mobile. The account avatar keeps a quiet yellow tint rather than competing with a filled primary action. Read-only email and deferred photos/deletion are explained in visible copy. The captured unchanged settings state correctly presents Save Changes as disabled.

## Reusable form and state facts

These are observed implementation facts, not additions to the global token contract:

- Authentication reuses the shared Input and Button components, with local 44px control-height overrides. Shared default input/button heights remain unchanged.
- Labels precede fields. Registration adds the name field and password-length guidance; login and registration use their corresponding autocomplete values.
- Password visibility has an explicit accessible label and pressed state. The icon occupies its own 44px target inside the password field.
- Pending submission disables the fieldset and primary action, exposes `aria-busy`, changes the action label and uses a spinner only when motion is allowed.
- Authentication errors use a semantic alert with a Danger edge and readable neutral text. Server/connection errors receive focus after the request settles. The client-validation failure branch sets an alert without that focus step.
- Account settings enables saving when profile/preferences differ from persisted account values. Pending saves disable the fieldset and change the action label; failures show an alert and successful saves use the existing toast pattern.
- The account menu truncates long identity text and exposes sign-out pending/failure feedback through established controls.

## Existing documentation drift

The parent design document's implementation-boundary prose still describes authentication and persistence as future work and users as fixture-driven. Its deferred-surfaces prose also describes authentication as unbuilt. This is historical scope text from the preceding identity revision: the current PRODUCT.md, README and account/authentication implementation now establish persisted accounts and preferences. Articles, sharing, inbox and collaboration remain demo data.

This is product-status drift, not evidence of a new visual system. The existing sidecar continues to describe the incumbent primitives; adding an auth-form illustration or changing primitive sizes there would unnecessarily promote a local composition into the global system. Both design files can remain intact for this ordinary extension. Any future refresh of their status prose should be explicitly scoped separately.

## Verification limits

This comparison used supplied screenshots and source inspection. The captures show desktop and mobile default states, including the disabled settings-save state; they do not prove all error, pending, focus, hover or open-menu renderings. Some captures include Next.js development indicators, which are review-environment chrome rather than shipping assets. No new shipping raster was introduced, so no new raster provenance record is required.

No dev server, browser interaction, authentication lifecycle test or contrast measurement was performed in this documentation pass. The finish review's ship verdict is supplied evidence, not a substitute for runtime verification. DESIGN.md, its sidecar, source files and other existing documents were preserved.
