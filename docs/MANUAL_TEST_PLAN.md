# LiveDocs — Manual test plan

A full manual pass over the app, written for a person clicking through it. Each case has an ID,
the steps, and what should happen. Tick the box when it passes; note the ID when it doesn't.

Run it once locally (`pnpm dev`) and again on the Vercel preview or production URL before
launch. Section 22 is the short smoke test to repeat after every deploy.

---

## 0. Setup

**Accounts.** You need three email inboxes you can read (real or disposable):

| Name  | Used as                                                    |
| ----- | ---------------------------------------------------------- |
| **A** | Owner of the test articles                                 |
| **B** | Existing, verified account who gets shared access          |
| **C** | No account yet; invited first, signs up through the invite |

**Browsers.** Two separate browser profiles (or one normal and one private window) so A and B can
be signed in at the same time. A phone, or devtools device mode at 375 px, for the mobile checks.

**Widths to check where a case says "responsive":** 1440 px (desktop), 1024 px, 768 px (tablet),
375 px (phone), 320 px (narrow phone).

**Before you start:** the environment has `DATABASE_URL`, `BETTER_AUTH_SECRET`,
`BETTER_AUTH_URL`, `RESEND_API_KEY`, `AUTH_EMAIL_FROM`, `LIVEBLOCKS_SECRET_KEY` and
`CLOUDINARY_URL` set, and `pnpm db:check` passes.

**Test images:** a small PNG, a JPEG, a WebP, a GIF, one image over 5 MB, and a non-image file
renamed to `.png` (or a `.bmp`).

---

## 1. Sign up and email verification

- [ ] **AUTH-01 Sign up.** Go to `/signup`, enter a name, account C's email and a 12+ character
      password, submit. → Button shows "Creating your account…", then you land on
      `/verify-email`. A "Verify your LiveDocs email" message with a 6-digit code arrives from
      `no-reply@livedocs.maazimran.dev`.
- [ ] **AUTH-01b Email already has an account.** Sign up again with account A's email (try it in
      capitals too). → Stays on `/signup`; the email field turns red with "An account with this
      email already exists. Log in instead", and the link goes to `/login`. No email is sent.
- [ ] **AUTH-02 Enter the code.** Type the 6 digits. → It submits by itself on the 6th digit,
      signs you in and opens `/articles` (or the page you were heading to).
- [ ] **AUTH-03 Wrong code.** Enter a wrong code. → Inline error; the field stays usable.
- [ ] **AUTH-04 Too many wrong codes.** Enter 5 wrong codes. → The 5th already says the code no
      longer works and to request a new one (not the generic "invalid" message); the right code
      then fails too, and a resent code works.
- [ ] **AUTH-05 Resend code.** Click resend. → A new code arrives and the old one no longer works.
      Clicking resend again within 60 s is blocked with a wait message.
- [ ] **AUTH-06 Expired code.** Wait more than 5 minutes, then enter the code. → Rejected as
      expired; resend works.
- [ ] **AUTH-07 Password rules.** Try an 11-character password, and one over 128 characters. →
      Inline error next to the field; nothing is submitted.
- [ ] **AUTH-08 Email validation.** Try `abc`, `abc@`, a 255+ character email, and an email with
      spaces around it. → Inline error for invalid ones; surrounding spaces are trimmed.
- [ ] **AUTH-09 Existing email.** Sign up with A's email. → Clear message that the account exists
      (or a redirect to log in); no second account.
- [ ] **AUTH-10 Leaving verification.** Close the tab after signing up, then open `/verify-email`
      directly. → Redirects to login (verification is only reachable right after signup or after
      a correct password on an unverified account).
- [ ] **AUTH-11 Unverified login.** Sign up with a new email, don't verify, then log in with the
      right password. → A fresh code is sent and you're taken to verification, not into the app.
- [ ] **AUTH-12 Password visibility.** Toggle "Show password". → Text shows and hides; the
      button's label changes.

## 2. Log in, log out, sessions

- [ ] **AUTH-20 Log in.** At `/login` with A's details. → Lands on `/articles`; your name and
      initials show in the account menu.
- [ ] **AUTH-21 Wrong password.** → Inline error; no hint whether the email exists.
- [ ] **AUTH-22 Login rate limit.** Fail 6 times within a minute. → Further attempts are refused
      with a "too many attempts" message; it works again after a minute.
- [ ] **AUTH-23 Return path.** Signed out, open `/articles/<some id>` or `/settings`. → Redirects
      to `/login?next=…`; after logging in you land back on that page.
- [ ] **AUTH-24 Unsafe return path.** Open `/login?next=https://example.com`. → After login you
      stay inside LiveDocs (`/articles`), never sent to another site.
- [ ] **AUTH-25 Already signed in.** While signed in, open `/login` and `/signup`. → Redirected
      into the app.
- [ ] **AUTH-26 Log out.** Account menu → Sign out. → Back on `/login`. The browser Back button
      doesn't show private pages (they redirect to login).
- [ ] **AUTH-27 Session survives reload.** Reload, close and reopen the browser. → Still signed in.
- [ ] **AUTH-28 Session ended elsewhere.** Sign out in one tab, then in the other tab change a
      share role or create an article from the palette. → One "Your session ended" toast with
      **Sign in**; clicking it opens login and returns to the same page afterwards.
- [ ] **AUTH-29 Root URL.** Open `/`. → Redirects to `/articles` (or login when signed out).

## 3. Forgot and reset password

- [ ] **AUTH-40 Request reset.** "Forgot password" from login, enter A's email. → Confirmation
      screen. A reset link arrives.
- [ ] **AUTH-41 Unknown email.** Request a reset for an email with no account. → Same
      confirmation (doesn't reveal whether the account exists); no email sent.
- [ ] **AUTH-42 Reset.** Open the link, set a new password. → Success; log in with the new
      password works and the old one fails.
- [ ] **AUTH-43 Other sessions end.** Be signed in as A in browser 2, reset the password in
      browser 1. → Browser 2 is signed out on its next action or reload.
- [ ] **AUTH-44 Link used twice.** Open the same reset link again. → "Link already used" state
      with a way to request a new one.
- [ ] **AUTH-45 Expired link.** Use a link older than 30 minutes. → Expired state.
- [ ] **AUTH-46 Older link.** Request two resets, use the first link. → Rejected; only the newest
      works.

## 4. Articles list

- [ ] **LIST-01 Empty state.** New account C opens `/articles`. → Friendly empty state with a way
      to create an article.
- [ ] **LIST-02 Create.** Click "New Article". → A new untitled article opens in the editor and
      later shows in the list.
- [ ] **LIST-03 Rows.** Create several articles with different titles and bodies. → Each row
      shows the title (or "Untitled"), a snippet, access, people and the date column.
- [ ] **LIST-04 Scopes.** As B (who has shared articles), switch All / Mine / Shared. → Mine shows
      only owned, Shared only shared with you, All both. The counts match. The URL updates.
- [ ] **LIST-05 Search.** Search by a word in a title, then by a word only in the body. → Both
      find the article. A search with no results shows a clear "no results" message.
      Special characters (`%`, `_`, quotes) search literally.
- [ ] **LIST-06 Sort.** Sort by title, Created and Updated. Click the title/date headers to
      reverse. → Order changes correctly; the date column label switches between Created and
      Updated; the sort menu closes after a pick.
- [ ] **LIST-07 Pagination.** With more articles than the page size, change pages and page size.
      → Correct rows; the URL keeps page and size; reloading keeps them.
- [ ] **LIST-08 URL state.** Copy a URL with search, scope, sort and page set, open it in a new
      tab. → Same view.
- [ ] **LIST-09 Delete.** Delete an owned article from its row. → Confirm dialog; after confirming,
      the button says "Deleting…", then an "Article deleted" toast names it and the row and the
      "N of 20" meter update at the same moment (no lingering row). Deleting takes about a second;
      the live room and images are removed just after. Cancel leaves it untouched.
- [ ] **LIST-10 Delete is owner-only.** As B, look at an article shared with you. → No delete
      action.
- [ ] **LIST-11 Article limit.** Watch the "N of 20 articles" meter as you create articles. At 20,
      New Article is disabled; hovering or focusing it explains why, and ⌘K shows "New article"
      disabled with the same reason. Delete one. → The meter drops and the button works again.
- [ ] **LIST-12 Loading.** Throttle the network (devtools "Slow 3G"). → Table headers and controls
      stay; only data cells shimmer.
- [ ] **LIST-14 People column.** As A, share an article with B. → A's row shows B's avatar under
      People (hover for the name); B's row for it shows A. Unshared articles show "—". No emails
      appear anywhere in the list.
- [ ] **LIST-13 Responsive.** Check at all widths. → Access column appears from 640 px, People
      from 768 px; phones show access under the title; no horizontal page scroll.

## 5. Global search and command palette

- [ ] **PAL-01 Open.** Press ⌘K / Ctrl+K, and click the search control in the header. → Palette
      opens with the input focused.
- [ ] **PAL-02 Search.** Type part of a title. → Skeleton rows while loading, then matching
      articles. Arrow keys move the selection; Enter opens it.
- [ ] **PAL-03 Create.** Use the create action in the palette. → Opens a new article.
- [ ] **PAL-04 Close.** Escape and clicking outside close it; focus returns to where it was.
- [ ] **PAL-05 Cached query.** Search the same term again. → Results show instantly.

## 6. Editor basics

- [ ] **ED-01 Open.** Open an article. → Spinner "Opening the live document…", then the
      document. The header shows the title, a status line (Saving… / Saved) and your role.
- [ ] **ED-02 Type.** Type a few paragraphs. → Status goes to "Saving…" then "Saved". Reload: all
      text is there.
- [ ] **ED-03 Formatting.** Try Bold, Italic, Underline, Strikethrough, inline Code, Heading 1/2/3,
      Quote, Code block, bulleted, numbered and task lists, alignment (left/centre/right),
      divider and table. → Each applies and survives a reload. The text-style menu shows the
      current style and its shortcut.
- [ ] **ED-04 Keyboard shortcuts.** ⌘/Ctrl+B, I, U, Z, Shift+Z. → Work as labelled in the menus.
- [ ] **ED-05 Undo/redo.** Make edits, undo and redo via toolbar and keyboard. → Only your own
      edits are undone (not a collaborator's).
- [ ] **ED-06 Undo after pasting an image at the end.** Paste an image as the last thing in the
      document, press undo. → The image goes, the text stays, no error, no stray empty lines.
- [ ] **ED-07 Links.** Select text → link button → enter `https://example.com`. → Link created;
      the popover can edit and remove it. `javascript:alert(1)` is rejected.
- [ ] **ED-16 Link bar.** Click inside a link. → A small bar appears under the link with its
      address, Open, Copy, Edit and Remove; tooltips name each, and Open shows Ctrl/⌘+Click.
      Open and the address open the link in a new tab; Copy shows a tick and "Copied"; Edit turns
      the bar into a field (Enter saves, Escape cancels, `javascript:…` shows an inline error);
      Remove unlinks, and undo brings it back. Moving out of the link hides the bar.
- [ ] **ED-17 Ctrl/⌘-click.** While editing, plain-click a link → the cursor goes into it.
      Ctrl-click (⌘-click on a Mac) → the link opens in a new tab.
- [ ] **ED-18 Table bar.** Insert a table and click into a cell. → A bar appears above the table:
      add row above/below, delete row, add column left/right, delete column, header row (shows
      pressed when on), delete table. Each works and undo reverses it. Clicking outside the table
      hides the bar. At 375 px the bar fits on screen.
- [ ] **ED-08 Rename.** Use the title rename popover. → New title shows in the header, the tab and
      (after going back) the list. An empty title shows "Untitled". A 201+ character title is
      rejected.
- [ ] **ED-09 Title failure.** Go offline (devtools), rename. → "Title not saved" with Retry;
      Retry works once back online.
- [ ] **ED-10 Word count.** Type and delete. → The toolbar word count updates live.
- [ ] **ED-11 One page width.** Open an article. → The page has one fixed width (776 px); Settings
      has no editor width option any more.
- [ ] **ED-12 Spellcheck.** Turn spellcheck off in Settings. → No red underlines in the editor.
      With the article already open in another tab, save the change in Settings → that tab's
      editor follows within a second, without a reload. (Browser add-ons such as Grammarly or
      Edge's Microsoft Editor ignore this setting.)
- [ ] **ED-14 Heading sizes.** Add H1, H2 and H3 headings above body text. → 32, 26 and 21 px,
      all in the heading colour; H3 clearly reads as a heading, not bold body text.
- [ ] **ED-15 Bottom space.** Scroll to the end of a long article. → About 64 px of page below the
      last line, not a large empty band.
- [ ] **ED-13 Leaving mid-save.** Type, then immediately click Back to the list. → Nothing is
      lost; reopening shows the last words.
- [ ] **ED-14 Large document.** Paste a very long text (about 300 KB) into a test article. → The
      text stays in the editor, and within about 15 s a warning strip says the article is longer
      than LiveDocs can keep a copy of, so the public link, downloads and search show the last
      version that fit. Delete most of it. → The strip goes away after the next save (~10 s).
- [ ] **ED-15 Paste from the web.** Paste formatted content from a web page or Google Docs. →
      Headings, lists and links come through sensibly; scripts and styles don't.
- [ ] **ED-16 Responsive.** At 375 px: header folds Insights, Download, search and "Here now" into
      the ⋯ menu; the toolbar scrolls or wraps without breaking the page.

## 7. Images

- [ ] **IMG-01 Toolbar upload.** Image button → upload a PNG. → A dimmed preview with a progress
      bar, then the real image in place. Reload: still there.
- [ ] **IMG-02 Formats.** Upload JPEG, WebP and GIF. → All work.
- [ ] **IMG-03 Paste a file.** Copy an image file (or a screenshot) and paste. → Uploads and
      appears.
- [ ] **IMG-04 Drag and drop.** Drop an image file into the document. → Lands where dropped.
- [ ] **IMG-05 Image by URL.** Image popover → paste a public image URL. → Inserted.
- [ ] **IMG-06 Alt text.** Hover an image → two round buttons appear just right of it (on phones,
      tap the image: they sit inside its top-right corner). Click the captions button → a small
      dialog with a thumbnail, the current alt text and a counter. Saving empty shows an error;
      Enter saves, Shift+Enter adds a line. → Saved after reload and in downloads.
- [ ] **IMG-06b Remove from the image.** Click ✕ beside an image. → It's removed; undo brings it
      back. Moving the pointer from anywhere along the image's right edge to the buttons keeps them
      visible; a selected image keeps them visible without hovering. Viewers see no buttons.
- [ ] **IMG-07 Too big.** Upload the >5 MB file. → Error toast right away, before any upload.
- [ ] **IMG-08 Wrong type.** Upload the non-image file. → Error toast right away.
- [ ] **IMG-09 Batch order.** Select 3–5 images at once, at the end of a paragraph and again in the
      middle of one. → They land in the order you picked them, not the order they finish.
- [ ] **IMG-10 Mixed batch.** Pick 2 good images and 1 bad file together. → One error toast
      straight away for the bad file; the good ones still upload.
- [ ] **IMG-11a Image count.** Open the toolbar's Insert image. → It shows "N of 10 uploaded
      images" (the same image shown twice counts once). With 10, Upload from your device is
      disabled but still focusable, and the text explains why in amber; inserting by link still
      works.
- [ ] **IMG-11b Image limit.** Put 10 images in one article, then add another. → Its preview shows,
      then disappears with an "Image limit reached" toast. Delete one image, wait ~10 s, add again.
      → It uploads.
- [ ] **IMG-11d Slot freed right away.** Upload 10 images within a minute or two, remove one, wait
      ~10 s, add another. → It uploads; there's no five-minute wait for a recent upload's slot.
- [ ] **IMG-11c Daily upload limit.** (Optional, slow) After 50 uploads in 24 hours, add another.
      → Preview disappears with a "Daily upload limit reached" toast.
- [ ] **IMG-11 More than 10.** Pick 11+ images. → "Only 10 images at a time" toast; the first 10
      upload.
- [ ] **IMG-12 Typing during upload.** Insert an image, then keep typing while it uploads. → The
      image lands where you inserted it, not after your new text; your cursor doesn't jump.
- [ ] **IMG-13 Leaving during upload.** Start an upload of a large image, go back to the list
      immediately. → No error toast; reopening shows no half-finished image.
- [ ] **IMG-14 Copy from another article.** Copy content with an image from article X, paste into
      article Y, wait a few seconds. → The image still shows. (Optional: in devtools its URL now
      contains Y's id.) Delete article X → the image in Y still shows.
- [ ] **IMG-15 Undo the copy.** Paste an image from another article, wait, then undo once. → The
      image is removed.
- [ ] **IMG-16 Collaborator sees it.** With B in the same article, upload an image. → B sees it
      appear once it finishes (B never sees the blurry preview).
- [ ] **IMG-17 Viewer can't upload.** As a Viewer, there is no image button and pasting or
      dropping does nothing.
- [ ] **IMG-18 Cleanup.** Remove an image from the document and wait. → (Server side, check later)
      It's deleted from Cloudinary after about 7 days. Deleting an article removes all its images.

## 8. Downloads

- [ ] **DL-01 Formats.** Header Download (or ⋯ on phones) → Plain text, Markdown, HTML. → The
      button shows progress, then the file saves and a "… downloaded" toast names the file.
- [ ] **DL-02 Content.** Open each file. → TXT has the text; Markdown keeps headings, lists, links,
      tables and images; HTML opens in a browser and looks right.
- [ ] **DL-03 Latest text.** Type a new sentence and download straight away. → The file includes
      it.
- [ ] **DL-04 Non-English titles.** Titles in Urdu or another script, and with an emoji. → The file
      name keeps those characters.
- [ ] **DL-05 Long title with emoji.** A 79-letter title followed by an emoji. → Download works.
- [ ] **DL-06 Odd titles.** Titles like `///`, `a/b:c*d`, or empty. → Downloads work with a safe
      name (falls back to "article").
- [ ] **DL-07 Failure.** Go offline and download. → "Download failed" toast with a reason.
- [ ] **DL-08 Viewer downloads.** As a Viewer, with "Allow viewers to download" off then on. → No
      Download control when off; works when on.

## 9. Insights

- [ ] **INS-01 Open.** Click Insights. → Desktop: a right rail. Tablet: a right sheet. Phone: a
      bottom sheet.
- [ ] **INS-02 Numbers.** Compare word, character, paragraph and heading counts and reading time
      with the document. → They match and update as you type.
- [ ] **INS-03 Outline.** Add H1–H3 headings. → The outline lists them; clicking one scrolls to it;
      the current section is highlighted as you scroll.
- [ ] **INS-04 Viewer and public.** Insights also works for Viewers and on the public `/view` page.

## 10. Sharing (as the owner)

- [ ] **SH-01 Open the dialog.** Click Share. → Dialog lists people with access, general access and
      the downloads switch.
- [ ] **SH-02 Invite an existing user.** Invite B as Viewer. → Inline status under the field; B
      gets an email linking straight to the article; B appears in the list.
- [ ] **SH-03 Invite a new person.** Invite C's email as Editor. → C's row shows as pending; C
      gets an email linking to sign up with the invite.
- [ ] **SH-04 Invite validation.** Invalid email, your own email, an already invited email with
      the same role. → Clear inline messages. Re-inviting with another role changes the role.
- [ ] **SH-05 Recipient limit.** The dialog shows "N of 10 people" (you included). Invite until it
      reads 10 of 10. → The email field says "This article is full" with an explanation, and an
      expired invitation's Renew is disabled with a tooltip. Remove someone. → Inviting works again.
- [ ] **SH-06 Change role.** Change B Viewer → Editor. → "Access updated" toast naming B.
- [ ] **SH-07 Remove access.** Choose "Remove access" for B. → "Access removed" toast; B leaves the
      list.
- [ ] **SH-08 Resend / renew.** Resend a pending invitation, then try again immediately. → First:
      "Invitation resent" toast and a new email. Second within a minute: an error toast. For an
      expired invite (older than 7 days), the button says Renew and works.
- [ ] **SH-09 Email failure.** (If you can make Resend fail, e.g. a bad API key on a test
      deployment) → "Email didn't send" toast; access is still saved.
- [ ] **SH-10 Public link.** Switch General access to "Anyone with the link". → Copy link shows
      "Copied" the moment you click, with no wait (the public copy refreshes in the background); the
      link opens `/view/<id>` signed out. Switch back to Restricted → the link
      shows "unavailable".
- [ ] **SH-11 Downloads switch.** Toggle "Allow viewers to download". → Switch updates; Viewers and
      link visitors gain or lose Download.
- [ ] **SH-12 Copy link blocked.** Block clipboard access in the browser and copy. → "Couldn't
      copy the link" toast with a reason.
- [ ] **SH-13 Owner-only.** As an Editor or Viewer. → No Share button (or no management controls).
- [ ] **SH-14 Phone layout.** Open Share at 375 px with 10 people. → The dialog fits and scrolls;
      nothing is cut off.

## 11. Invitations and accepting access

- [ ] **INV-01 Existing user.** B opens the invite email link while signed in. → The article opens
      directly.
- [ ] **INV-02 Signed out.** B opens the link while signed out. → Login with an invitation notice,
      email prefilled; after login, the article opens.
- [ ] **INV-03 New user signs up.** C opens the invite link. → Signup with the notice and email
      prefilled; after the code, C lands on the article with the invited role.
- [ ] **INV-04 Account already exists.** Open a `/signup?invite=…` link for an email that already
      has an account. → Redirected to log in.
- [ ] **INV-05 Wrong account.** Signed in as A, open B's invite link. → A "You don't have access"
      screen with **Back to articles** and "Signed in as A". No Switch account button.
- [ ] **INV-08 Invite signup copy.** Open C's invite signup link. → The notice shows who invited
      you and the article; there is no "Create your account with the invited email…" line.
- [ ] **INV-09 Opens by itself.** As B, open an article URL of A's before A shares it. → "You don't
      have access", with "it opens here by itself" in the footnote. A shares it with B. → Within
      about 10 seconds B's tab opens the article, with no reload.
- [ ] **INV-10 Opens straight away.** A shares an article B has never opened; B opens it from the
      list or the email at once. → The editor opens; B never sees "This article isn't available".
- [ ] **INV-06 Revoked invite.** Revoke C's pending invite, then open its link. → Doesn't grant
      access.
- [ ] **INV-07 Forwarded link.** B forwards the article URL to someone without access. → They see
      "no access", never the content.

## 12. Roles in the editor (B's side)

- [ ] **ROLE-01 Editor.** As an Editor, B can edit the title and body, upload images and download.
      → No Share management, no delete.
- [ ] **ROLE-02 Viewer.** As a Viewer, B sees the live document read-only: no toolbar, title as a
      heading, status "Live", Insights available, Download only if allowed.
- [ ] **ROLE-03 Live downgrade.** B is editing; A changes B to Viewer. → Within about a second, B's
      editor becomes read-only with an "Your access changed" toast. B's text so far is kept.
- [ ] **ROLE-04 Live upgrade.** A changes B back to Editor. → B can edit again within a second or
      two, with a toast.
- [ ] **ROLE-05 Live revoke.** A removes B while B has the article open. → B sees "This article
      isn't available" (or access ended) within a second.
- [ ] **ROLE-06 Shared with you toast.** While B is on the list page, A shares a new article with
      B. → Within 30 s B gets "“Title” was shared with you" with **Open**, which opens it.

## 13. Realtime collaboration (A and B together)

- [ ] **RT-01 Presence.** A and B open the same article. → Each sees the other's avatar in the
      header and a named, coloured caret.
- [ ] **RT-02 Live typing.** Both type in different paragraphs. → Each sees the other's text within
      a second.
- [ ] **RT-03 Same paragraph.** Both type in the same paragraph at the same time. → No text is
      lost or duplicated; both end up with identical documents.
- [ ] **RT-04 Selections.** B selects text. → A sees B's coloured selection with B's name.
- [ ] **RT-05 Title rename.** A renames. → B's header updates without a reload (unless B is
      mid-rename).
- [ ] **RT-06 Snapshot.** Both close the article; open the list and the public link. → The snippet,
      search and public page show the latest text (allow about 10 s after the last keystroke).
- [ ] **RT-07 Reload mid-edit.** A types and reloads immediately. → Text is there.
- [ ] **RT-08 Offline and back.** A goes offline (devtools), types, comes back online. → The
      offline notice shows while offline, A's text syncs afterwards, a "Back online" toast
      appears, and B sees A's text.
- [ ] **RT-09 Many tabs.** Open the same article in 3 tabs as A. → Avatars de-duplicate (A shows
      once).
- [ ] **RT-10 Delete while open.** A deletes the article while B has it open. → B sees an
      unavailable screen; it's gone from B's list.

## 14. Public reading (`/view/<id>`)

- [ ] **PUB-01 Read.** Signed out, open the public link. → Title, author, date, the document
      read-only, and Insights. No editing anywhere.
- [ ] **PUB-02 Downloads.** With downloads off: no Download. Turn it on while the page is open →
      the Download menu appears without a reload and works.
- [ ] **PUB-03 Turned off.** The owner switches back to Restricted. → The open public page
      changes (on focus, or within 30 s) to "This link isn't available" with the large logo and
      "Go to LiveDocs". Reloading shows exactly the same page.
- [ ] **PUB-04 Bad IDs.** Open `/view/not-a-uuid` and a random UUID. → The same "This link isn't
      available" page, no error details.
- [ ] **PUB-06 Full content.** Write an article with links, images, a table and H3s, wait ~15 s,
      then open its public link and download TXT/MD/HTML. → All text, images and the table are
      there in the page and every file (links used to freeze the saved copy).
- [ ] **PUB-05 No private data.** View the page source/network. → No owner email, share list or
      edit tokens.

## 15. Notifications inbox

- [ ] **NOT-01 New access.** After A shares with B, B's bell shows an unread badge. → The list
      item says who shared what and the role.
- [ ] **NOT-02 Open from inbox.** Click the item. → Opens the article and marks it read.
- [ ] **NOT-03 Mark read / all read.** → The badge and the row update the moment you click, before
      the server answers; "Mark all read" is disabled when nothing is unread. Offline, a mark-read
      that fails puts the unread state back.
- [ ] **NOT-04 Removed article.** Click an item for an article B lost access to. → Inline "no longer
      available" message in the inbox.
- [ ] **NOT-05 Pagination.** With many notifications, page through them.

## 16. Settings

- [ ] **SET-01 Load.** Open Settings. → Your name, email and preferences show; the section nav
      highlights the section you're in as you scroll.
- [ ] **SET-13 Section nav.** Click Writing, then Account, then Profile. → Each click highlights
      that item straight away and keeps it while the page scrolls. Scroll to the very bottom →
      Account is highlighted; back to the top → Profile.
- [ ] **SET-02 Save.** Change your name and spellcheck. → The save bar appears only
      when something changed; Save shows a "Settings saved" toast; the header name updates;
      reloading keeps the changes.
- [ ] **SET-03 Reset.** Change things, then Reset. → Back to saved values; the save bar disappears.
- [ ] **SET-04 Validation.** Empty name, a very long name. → Inline error; nothing saved.
- [ ] **SET-05 Save fails.** Go offline and save. → Inline error above the save bar; your changes
      stay in the form.
- [ ] **SET-06 Unavailable items.** Email change. → Clearly marked as not available; clicking does
      nothing harmful.
- [ ] **SET-14 Profile photo.** Settings → Profile → Upload photo, pick a PNG/JPEG. → The avatar
      dims with a percentage, then shows the photo cropped square; a "Profile photo updated" toast;
      the header avatar changes at once. A >5 MB file or a PDF shows an inline error before any
      upload. Change photo replaces it (the old file is deleted from Cloudinary).
- [ ] **SET-15 Photo everywhere.** With B's photo set: A sees it in the article list's People column,
      in Share → People with access, and on B's live avatar in an article they're both in. People
      without a photo show initials everywhere.
- [ ] **SET-16 Remove photo.** Click Remove. → Initials come back everywhere; the file is gone
      from Cloudinary. Deleting the account also removes every photo it uploaded.
- [ ] **SET-18 Photo only from Settings.** In the browser console, call
      `fetch("/api/auth/update-user", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: "https://example.com/p.png" }) })`.
      → 400 `INVALID_PHOTO`; the photo is unchanged everywhere.
- [ ] **SET-19 Photo upload cap.** Start more than 20 photo uploads in a day (for example 21
      `POST /api/account/photo` calls). → The 21st says you've uploaded a lot of photos today. After
      a change of photo, older unsaved uploads (over an hour old) are gone from the Cloudinary folder.
- [ ] **SET-17 Change password.** Settings → Account → Change password. A wrong current password,
      a new one under 12 characters, the same as the current one, and a mismatched confirmation
      each show an inline error. A valid change closes the dialog with "Password changed". → The old
      password no longer logs in; the new one does; this device stays signed in. With "Sign out
      other devices" on (the default), a second browser signed in as the same account is signed
      out.
- [ ] **SET-07 Unsaved changes.** Change something and navigate away. → You're warned or the change
      is clearly dropped (note which).
- [ ] **SET-08 Delete account dialog.** Settings → Account → Delete account. → A dialog says what
      goes, including how many articles you own; focus is in the password field. Keep account, ×
      and Escape close it, and the password is cleared. Check at 375 px too.
- [ ] **SET-09 Wrong or missing password.** Submit empty, then with a wrong password. → An inline
      error each time ("Enter your password…", "That password isn't right"); nothing is deleted;
      the settings save bar doesn't appear.
- [ ] **SET-10 Attempt limit.** Six wrong passwords within a minute. → "Too many attempts. Wait a
      minute, then try again."
- [ ] **SET-11 Delete for real (use a throwaway account, B).** First give B an article with an
      image, shared with A, and make B an Editor on one of A's articles, which A has open. Then
      delete B with the right password. → "Deleting…", then the sign-up page with "Your account
      has been deleted". B can't log in. B's article is gone for A, and so is its image in
      Cloudinary. A's article is still there, B is gone from its share dialog and avatars, and the
      text B wrote stays.
- [ ] **SET-12 Other devices.** Sign B in on a second browser first, then do SET-11. → The second
      browser's next action shows the session-ended toast and goes to login.

## 17. Toasts

- [ ] **TST-01 Look.** Trigger a success (download), an error (bad image) and an info (role
      change). → Yellow seal with a check for success, red "!" for errors, neutral for info. A
      countdown line drains along the bottom.
- [ ] **TST-02 Timing.** Success and info stay about 4.5 s, errors about 7 s.
- [ ] **TST-03 Pause.** Hover over a toast or tab into it. → The countdown pauses; it resumes when
      you leave.
- [ ] **TST-04 Dismiss.** The × button and Escape (with focus inside) close it.
- [ ] **TST-05 Stack.** Trigger 5 quickly. → At most 3 show; the oldest leave first; the newest
      sits nearest the corner.
- [ ] **TST-06 Phone.** At 375 px, toasts are full width with side gutters and don't cover the
      header.
- [ ] **TST-07 Reduced motion.** Turn on "reduce motion" in the OS. → Toasts fade instead of
      sliding.
- [ ] **TST-08 Background tab.** Start a download, switch tabs, come back. → The toast is still
      shown.
- [ ] **TST-09 Never shown.** No toasts while typing, on autosave, for presence, on login/signup
      errors or for validation errors.

## 18. Moving between pages (shared workspace)

The header, toasts, search palette and loaded data are shared by the article list, Settings and
the editor, so they should carry over when you move between them.

- [ ] **NAV-01 Toast survives opening an article.** Delete an article from the list, then
      immediately open another one. → The "Article deleted" toast is still visible in the editor
      and finishes its countdown there.
- [ ] **NAV-02 Toast survives leaving an article.** Download a file in the editor, then click
      "Articles" in the header right away. → The "… downloaded" toast stays on the list page.
- [ ] **NAV-03 Header doesn't reload.** Move list → article → Settings → list. → The header never
      blanks or flashes; the bell's unread badge and your initials stay put.
- [ ] **NAV-04 Header layout per page.** In an article, the header shows the title, status and
      the article's buttons; on the list and Settings, the nav links and full search bar return and
      no article buttons are left behind.
- [ ] **NAV-05 Fresh list after renaming.** Rename an article in the editor, go back with the
      header "Articles" link. → The list shows the new title straight away, never the old one.
- [ ] **NAV-06 Fresh list after Back.** Rename an article, then use the browser's Back button. →
      The new title shows (at most a brief refresh, never the old title for long).
- [ ] **NAV-07 New article from elsewhere.** In another tab create an article, then return to the
      list in the first tab through the header. → The new article is listed.
- [ ] **NAV-08 Name change reaches the header.** Change your name in Settings and save. → The
      header initials and account menu update without a reload.
- [ ] **NAV-09 Shared-with-you across pages.** While B moves between the list and an article, A
      shares a new article with B. → B gets the "shared with you" toast (within ~30 s) and it
      isn't lost when B switches pages.
- [ ] **NAV-10 Editor fills the screen.** Open a long article at desktop and 375 px. → Only the
      document area scrolls; the page itself doesn't, and the header and toolbar stay visible.
- [ ] **NAV-11 List and Settings scroll normally.** On a long list and on Settings, the whole
      page scrolls and the header sticks to the top.
- [ ] **NAV-12 Palette everywhere.** ⌘K / Ctrl+K from the list, Settings and an article, and open
      an article from each. → Works every time; from an article with an unsaved title, you're
      asked or it saves first.
- [ ] **NAV-13 Skip link.** On each page press Tab once, then Enter on "Skip to content". → Focus
      lands in that page's main content.
- [ ] **NAV-14 Liveblocks badge.** Open an article. → The "Powered by Liveblocks" badge is
      bottom-left. Go to the list, then Settings. → The badge is gone; "Save changes" is clickable.
- [ ] **NAV-14b Header switches with the title.** From the list, open an article (and use Back).
      → The header never shows the article title next to the full nav/search bar; it changes to
      the editor layout in the same moment the title appears.
- [ ] **NAV-15 Sign out and in as someone else.** Sign out from an article page, sign in as B. →
      Nothing of A's (list, toasts, notifications) shows for B.

## 19. Errors, status screens and edge cases

- [ ] **ERR-01 Not found.** Open `/articles/<random uuid>` and `/articles/not-a-uuid`, and a random
      URL like `/nope`. → A clean not-found screen with a way back. `/nope` shows "This page isn't
      here" with the large centred logo and "Go to LiveDocs".
- [ ] **ERR-02 No access.** Open someone else's private article. → "No access" screen, nothing
      leaked.
- [ ] **ERR-03 Offline.** Go offline in the editor. → Offline notice after a moment (not for brief
      blips); editing continues locally; content syncs when back.
- [ ] **ERR-04 Slow network.** Use "Slow 3G" across list, editor and settings. → Loading states,
      no broken layouts, no duplicate actions from double-clicks.
- [ ] **ERR-05 Two tabs, same account.** Rename in one tab. → The other tab catches up.
- [ ] **ERR-06 Browser Back/Forward.** Navigate list → article → settings and back. → Each page
      restores properly.

## 20. Accessibility and responsiveness

- [ ] **A11Y-01 Keyboard only.** Do signup, login, create an article, format text, share and
      change settings using only the keyboard. → Everything is reachable; a visible yellow focus
      ring always shows where you are; the skip link appears on the first Tab.
- [ ] **A11Y-02 Screen reader.** With NVDA (Windows) or VoiceOver (Mac): icon buttons have names,
      error toasts are announced once and right away, success toasts once and politely, and form
      errors are read with their field.
- [ ] **A11Y-03 Zoom.** Browser zoom to 200%. → Nothing overlaps or gets cut off.
- [ ] **A11Y-04 Responsive sweep.** Visit every page at 1440, 1024, 768, 375 and 320 px. → No
      horizontal page scroll; header, dialogs, menus and sheets fit.
- [ ] **A11Y-05 Browsers.** Run the core flows in Chrome, Firefox, Safari (or iOS Safari) and Edge.

## 21. Security spot-checks

- [ ] **SEC-01 Direct API.** Signed out, call `GET /api/articles` and `GET /api/articles/<id>`. →
      401, no data.
- [ ] **SEC-02 Viewer writes.** As a Viewer, send `PATCH /api/articles/<id>` with a new title from
      devtools. → Refused.
- [ ] **SEC-03 Other person's article.** As B, fetch an article of A's that isn't shared. → 404
      (not 403, so its existence isn't revealed).
- [ ] **SEC-04 Unsafe content.** Try to save a `javascript:` link or an `<script>` in pasted HTML.
      → Not executed, not saved as a live link.
- [ ] **SEC-05 Secrets.** Search the page source and JS bundles for `sk_`, `cloudinary://`, `re_`
      and the database host. → Not present.

## 22. Production smoke test (after every deploy)

- [ ] **PROD-01** Open the production URL over HTTPS; the login page loads with the logo.
- [ ] **PROD-02** Sign up a fresh account; the verification email arrives from the real domain.
- [ ] **PROD-03** Create an article, type, reload: content saved.
- [ ] **PROD-04** Upload an image; it appears and survives a reload.
- [ ] **PROD-05** Share with a second account; they get the email and can open it.
- [ ] **PROD-06** Both type together; carets and text sync.
- [ ] **PROD-07** Turn on the public link; it opens signed out.
- [ ] **PROD-08** Download Markdown.
- [ ] **PROD-09** Password reset email arrives and works.
- [ ] **PROD-10** Delete the test article; no errors in the Vercel logs.

## 23. Pull request checks (CI)

- [ ] **CI-01 Runs on a PR.** Open a pull request into `main`. → The "Type check, lint and test"
      check starts by itself and passes; it runs no build.
- [ ] **CI-02 Reports every failure.** On a throwaway branch, add a type error and an unused
      variable. → The check fails at Type check, and Lint and Test still run and report.
- [ ] **CI-03 New pushes.** Push twice quickly to the same PR. → The older run is cancelled.

## 24. Landing page (`/`)

- [ ] **LAND-01 Signed out.** Open `/` in a private window. → Header, hero, "How it works" and the
      footer. No pill above the headline. The hero reads "Write together, on the same page." with
      Create account (yellow, arrow) and Log in, and the editor screenshot beside it: an article,
      Daniel Reyes's named selection and the Insights panel.
- [ ] **LAND-02 Signed in.** Open `/` while signed in. → You go straight to `/articles`.
- [ ] **LAND-03 Header matches the app.** Compare the landing header with the signed-in header at the
      same width. → Same 64 px height, same 20 px (phone) / 24 px side gutters, the real logo at the
      far left, and "How it works" / "Log in" look and hover exactly like Articles / Settings (fog
      text, a soft white wash on hover). A faint yellow line runs along the bottom edge.
- [ ] **LAND-04 How it works.** Click "How it works" in the header. → The page scrolls so the
      section starts right under the header, and the header item turns yellow (active) while the
      section is on screen; scroll back to the top and it returns to grey.
- [ ] **LAND-05 Hero layout.** Desktop (1024 px and up): text left, screenshot right, a soft yellow
      light behind both. Narrow the window below 1024 px. → The screenshot drops under the buttons;
      nothing is cut off.
- [ ] **LAND-06 Steps.** Scroll to "How it works". → Four steps (Create an account, Start an
      article, Invite collaborators, Write together). Desktop: one row; the numbered markers turn
      yellow and a yellow line runs from 1 to 4 the first time the row comes into view, ending at
      step 4. Below
      1024 px: a vertical timeline. No Create account block after the steps.
- [ ] **LAND-07 Reduced motion.** Turn on "reduce motion" in the OS and reload. → The steps are
      already lit, with no running line.
- [ ] **LAND-08 Footer.** → One row under the steps: "LiveDocs is a portfolio showcase project."
      with GitHub, LinkedIn and Portfolio (briefcase) icons; no logo row, no Log in / Create account
      links and no email. Each icon opens a new tab: github.com/SmokeNova, the LinkedIn profile, and
      maazimran.dev.
- [ ] **LAND-09 Phone (320 and 375 px).** → No sideways scroll; the header shows the logo without
      the wordmark, Log in and Create account; the headline, buttons and screenshot fit.
- [ ] **LAND-10 Actions.** Each Create account goes to `/signup`, each Log in to `/login`.
- [ ] **LAND-11 Keyboard.** Press Tab on a fresh load. → "Skip to content" appears first, then the
      header links in order, each with the yellow focus ring.

## 25. Maintenance mode

Needs `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (see `docs/MAINTENANCE_SETUP.md`).

- [ ] **MNT-01 Off.** With the key unset or `false`, `GET /api/maintenance` → `{"maintenance":false}`
      and the app works normally; `/maintenance` redirects to `/`.
- [ ] **MNT-02 On, pages.** `SET livedocs:maintenance true`, wait 10 s, open `/`, `/articles`,
      `/login` and a `/view/<id>` link. → Each lands on "We'll be right back", with the large logo
      centred above the heading (the same size as on the login page). Check it at 375 px too.
- [ ] **MNT-03 On, APIs.** `curl -i /api/articles` and a sign-in POST. → `503` with
      `Retry-After: 60` and the maintenance message. `/api/health` still returns `{"status":"ok"}`.
- [ ] **MNT-04 Open tab, going down.** Leave an article and the list open, then turn it on. → Within
      about 30 s each tab moves to the maintenance page by itself.
- [ ] **MNT-05 Open tab, coming back.** On the maintenance page, set the key to `false`. → Within
      about 30 s the tab returns to the app by itself.
- [ ] **MNT-06 Noom unaffected.** Toggling `livedocs:maintenance` doesn't change Noom, and
      `noom:maintenance` doesn't change LiveDocs.

---

## Recording results

For each failure, note the case ID, browser and width, which account, what you did, what
happened, and a screenshot. Re-run the whole section after a fix, not just the one case.
