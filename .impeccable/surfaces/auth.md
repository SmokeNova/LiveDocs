# Authentication

Mode: Operate. Extension of the established LiveDocs visual system.

## Direction contract

THESIS: One focused account task at a time: registration, email verification, login or password recovery.

OWN-WORLD: Inherit charcoal surfaces, Signal Yellow primary actions, Inter, modest radii and existing input/button primitives from `../DESIGN.md` and `globals.css`.

STORY: Identify LiveDocs, register, verify a six-digit email code, then log in to the workspace. Recover a forgotten password through a one-time emailed link. Preserve safe workspace destinations.

FIRST VIEWPORT: The supplied golden-layers logo is centered above the heading and supporting sentence, directly over a single narrow form. Keep generous field spacing, 48px controls, a full-width primary action and an account-switch link. On phones, retain the same order with comfortable gutters and 16px input text.

FORM: Direct form, derived from the precisely scoped email/password request; no visual-world change or concept tournament.

EXTENSION: `/verify-email` keeps a narrow form with six token-themed OTP slots, five-minute expiry copy and resend cooldown. Forgot/reset-password pages use the same logo, headings and 48px controls. Sender is `no-reply@livedocs.maazimran.dev`. No invitation-specific verification is introduced. Signup issues no session; verification returns to password login.

FEEDBACK: Specific inline validation identifies and focuses the first invalid field. Service errors use a tinted alert with an icon. Pending requests lock the form until failure or navigation. The primary action has a restrained yellow gradient, a soft warm shadow beneath it and a highlight on hover, with a small arrow movement; respect reduced motion. This auth-only hover light is explicitly requested by the user and does not change workspace controls.

FINISH: Validation authorized and completed on 12 October after Resend setup: desktop/mobile/narrow auth states reviewed, no overflow at 320px, detector result `[]`, 79 tests plus lint/types/build passing. Long recipient emails occupy their own line; attempt-exhaustion errors name the next action. POST forms and hydration gating protect credential submission. No independent ship verdict is claimed; see docs/EMAIL_REVIEW.md for scope and runtime limitations.
