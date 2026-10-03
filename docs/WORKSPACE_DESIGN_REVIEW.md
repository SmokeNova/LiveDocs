# Workspace design refinement

This pass extends PR #3 to the articles page, workspace header, global search,
notification menu and account menu. It follows Impeccable's Operate refinement
workflow and preserves Inter, Signal Yellow, existing routes and demo behavior.

## Changes

- Deepened Void, Carbon and Obsidian globally. The workspace header combines
  opaque Carbon with a neutral glossy sheen; the editor keeps its own 48px chrome.
- Fixed a real class-merging defect: `bg-surface-wash` was classified as a color,
  causing `cn` to drop the solid background. Custom background images are now
  registered separately, with regression coverage for both images and type sizes.
- Increased the workspace's outer measure from 1040px to 1280px, aligned header
  and content gutters, and strengthened the article heading and row typography.
- Replaced segmented access filters with underline tabs and aligned 40px search
  and sort controls. The table header is neutral; a yellow arrow identifies the
  active sort without filling the column. Document icons and role badges are quiet.
- Made the table responsive: Access appears at 640px, People at 768px and Updated
  at 1024px. Phone rows show access and time beneath titles, which can wrap to two
  lines. Row menus use separate 40px targets and consistent Lucide icons.
- Split global search into a 64px glowing input strip and a separate result panel,
  with 12px of transparent space. Added combobox/listbox semantics, arrow selection,
  Enter execution, explicit close control, helpful no-results copy and focus return.
  The trigger describes article and command search, matching the actual fixtures.
- Refined shared menu spacing, typography, neutral highlights and reduced-motion
  behavior. Account identity is readable and truncates long values. Inbox rows use
  Lucide kind icons and readable quotes; its fixed header sits above scrolling rows.
  Mark All Read disables when nothing is unread.
- Kept the supplied canonical logo and the existing auth layout. Shared large
  buttons are now 40px, default buttons 36px and input corners 8px. Compact editor
  toolbar variants remain available; auth's local 48px controls still override them.

## Verification

Browser checks used real UI components in a temporary synthetic-account preview
route, removed before production build. No Neon account was created or modified.
The actual authenticated route remains protected.

- Inspected 1920×1080, 768×1024, 390×844 and 320×740 layouts; no page overflow.
- Verified an opaque header at scroll position 52px, pinned at viewport top.
- Measured the search's transparent 12px gap and 64px input surface.
- Exercised scope filtering, local search/no-results, title sorting, keyboard
  search selection, Enter command execution, Escape dismissal/focus return,
  notification read state and account menu presentation.
- Unit tests: 32 passed, including five class-merging regression cases.
- Lint, TypeScript, production build and whitespace checks passed. Changed-file
  formatting passed; repository-wide `format:check` reports 40 existing warnings
  in unchanged files, which this scoped pass leaves alone.
- Independent Impeccable finish review: **ship**, with no material fixes after
  replacing soft viewport-only captures with crisp full-page evidence.

Local browser evidence is ignored under `.impeccable/review/workspace-*.jpg`.
The direction contract is `.impeccable/surfaces/workspace.md`; `README.md`, the
parent `DESIGN.md` and `.impeccable/design.json` describe the shipped system.

## PR relationship — planning only

PR #2 contains commits `86180b7` and `038571b`; PR #3 contains patch-equivalent
cherry-picks `45c64bb` and `2985d41`, followed by auth and design work. Bidirectional
`git cherry` confirms both old changes are included. A read-only `git merge-tree`
simulation reports conflicts across docs, dependencies, editor and UI files.

Recommended sequence: merge #2 first, then move only #3's commits after `2985d41`
onto updated main. An explicit `rebase --onto` can skip the duplicate Tiptap commits;
resolve any remaining overlaps, regenerate the lockfile if needed, rerun checks
and review the remaining auth/design diff before merging #3. Use a backup branch
and force-with-lease only when carrying out that later authorized rebase.

This task does not merge, rebase or close either PR.
