# Article editor

Mode: Operate. Refine the existing editor in the established Signal Yellow world.

THESIS: A durable writing surface whose save state and current access are trustworthy.

OWN-WORLD: Inter, near-black canvas, Carbon chrome, neutral hairlines and modest
corners. Existing yellow action/focus vocabulary; no new fonts, illustrations or glow.

FIRST VIEWPORT: Shared 64px application header with 20px phone / 24px desktop
side padding, followed by a compact 56px article bar with back, article identity,
save status, owner Share and Insights. Familiar 44px toolbar; editable 40px title and generous
prose column. The 340px desktop rail groups word, character, paragraph and heading
metrics in a 2x2 panel with a reading-time footer. A separate structure panel shows
H1/H2/H3 totals and real link, image and code-block counts above a clickable outline. On phones it
becomes an accessible dialog and the document stays wide.

STORY: Owners and email Editors open a UUID article, edit title/body, see
Unsaved/Saving/Saved, use real heading navigation and return to the listing with
acknowledged edits. Owners manage access through the sharing dialog. Private
Viewers retain the shared app shell and familiar document/Insights composition,
with a static title and View only state instead of toolbar or saving controls.

FEEDBACK: Debounced serialized saving; meaningful retry/conflict and local draft
download. Current permissions refresh without replacing an editable draft. An
Editor downgrade or revoked access pauses subsequent saves; the access-ended
state retains already-local unsaved text and offers local draft recovery and a
viewing-access check. Saved TXT downloads for Viewers depend on owner policy.
Shared editing uses revision conflicts, with no live synchronization. No fake
authorship/activity or synthetic live people. Preserve named
presence primitives for later realtime. Reduced-motion control/popup feedback.
Initial article and editor-bundle loading use a centered yellow spinner beneath
the shared app header, as requested. Insights update locally without refetching.
Other surfaces keep their structure and shimmer only data with subtle yellow tint.

FINISH: Independent sharing finish review returned SHIP on 12 October 2026 with
no material fixes and the Operate/Read verification ceiling reached. Final private
Viewer and access-loss phone evidence is recorded in
`docs/SHARING_DESIGN_REVIEW.md`; saved TXT bytes were verified, while actual
browser delivery of the local draft download remains unverified. The incumbent
visual system is preserved. No screen-reader or independent backend review is
implied by the UI verdict.
