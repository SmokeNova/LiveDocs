# Images and downloads

Owners and Editors can upload images into an article from the toolbar, by pasting or by dropping
files. Image files live in Cloudinary. The document and Postgres store only each image's
delivery URL. Every reader with download access can save an article as plain text, Markdown or
HTML.

## Setup

1. Create a free account at [cloudinary.com](https://cloudinary.com) (no card needed).
2. In the Cloudinary console, open **Settings → API Keys** and copy the **API environment
   variable**. It looks like `cloudinary://<api_key>:<api_secret>@<cloud_name>`.
3. Set it as `CLOUDINARY_URL` in `.env.local`, and in the Vercel project for deployments. It is
   server-only; the API secret never reaches the browser.
4. Apply migration `0004_article_images` (`pnpm db:migrate`), then run `pnpm db:check`.

Without `CLOUDINARY_URL`, uploads explain that they aren't configured and image cleanup is
skipped. Everything else (URL images, downloads, collaboration) keeps working.

## How uploads work

| Step                              | What happens                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pick, paste or drop               | The browser checks the type (PNG, JPEG, WebP, GIF; never SVG) and size (≤ 5 MB) and shows a local preview with a progress bar where the image will go                    |
| `POST /api/articles/:uuid/images` | Verified session, exact origin, rate limit, Owner/Editor grant, per-article and per-day limits; records a row and signs one upload                                       |
| Upload                            | The browser sends the file straight to Cloudinary, so bytes never pass through Vercel                                                                                    |
| Insert                            | The browser preloads the optimised URL (`f_auto,q_auto,c_limit,w_1600`), then swaps the preview for a real image node. Alt text starts as the filename and can be edited |

- **The preview is local only.** It's a ProseMirror decoration, not a document node, so
  collaborators and the saved snapshot never see a `blob:` URL. It is anchored with a Yjs relative
  position because remote edits replace the whole ProseMirror document.
- **Signed parameters** fix the public ID (`livedocs/articles/<articleId>/<imageId>`), the allowed
  formats, `overwrite: false` (a reused signature can't replace an image) and an incoming
  `c_limit,w_2560,h_2560` resize, so stored originals stay small. Signatures expire after an hour.
- **Limits:** 10 images per article, 50 uploads per person a day and 5 MB per image, plus the
  shared 60 requests a minute. They protect the Cloudinary Free credits.
  - An image holds one of the article's slots while the saved snapshot shows it, or for 5 minutes
    after its upload was signed if no snapshot has shown it yet (it may still be landing). The
    first snapshot that shows an image sets `article_images.placed_at` (migration `0005`), after
    which only the snapshot counts: removing it frees its slot at the next snapshot, even minutes
    after upload, not after the 7-day cleanup.
  - The snapshot trails the live document by about ten seconds, so when an article looks full the
    route re-reads the live document once (`collaboration().refresh`) and checks again.
  - 5 MB is checked in the browser. A signed upload can't carry a size limit, so a client that
    skips the check is only stopped by Cloudinary Free's own 10 MB cap.
  - A refused upload removes its preview and shows one "Image limit reached" (or "Daily upload
    limit reached") toast for the batch.
  - The toolbar's Insert image shows "N of 10 uploaded images" (counted from images in the
    article's Cloudinary folder) and disables Upload at 10, before anyone tries. Linking an
    image by URL isn't counted.
- **Several files at once** upload in parallel but land in the order they were picked, including
  at the end of a paragraph, where the image is placed after it. Wrong types and sizes show one
  toast straight away; upload failures show one more when the batch finishes. Text typed while
  an image uploads goes after its preview, so the image lands where it was inserted. Leaving the
  article cancels uploads still in flight.
- **Images pasted or dropped from another article** are copied into this article's folder: the
  extension asks for a normal ticket and passes Cloudinary the original's URL to fetch, then swaps
  the `src` on the shared Yjs elements (an untracked origin, so undoing the paste still removes the
  copy). Without the copy, deleting the other article would break the image here. If copying fails,
  a toast says the image still points at the other article (one toast however many images failed).

## Cleanup

- **Article deleted:** after the row is gone, every file under the article's prefix is deleted
  (`delete_resources_by_prefix`). Best effort and logged, like the Liveblocks room.
- **Account deleted:** every article the account owns is deleted, and its prefix is removed the
  same way, and so is the account's profile photo folder (`livedocs/avatars/<userId>/`). Images the person uploaded into other people's articles stay, because they're part of
  those documents. See section 6 of [AUTH_SETUP.md](AUTH_SETUP.md).
- **Image removed from a live article:** each time a changed snapshot is saved, uploads the
  document no longer shows are marked `detached_at` (uploads under an hour old are skipped, since
  they may still be in flight). An image that comes back, for example through undo, is unmarked.
  Images detached for more than seven days are deleted from Cloudinary, and then their rows; a
  Cloudinary failure leaves the rows to retry on the next snapshot. No cron job is needed. The
  sweep runs in `after()`, so the sync and download responses don't wait for it.
- Articles are always hard-deleted. Shares, documents, notifications and image rows go with them
  through cascading foreign keys.

## Downloads

`GET /api/articles/:uuid/download?format=txt|md|html` and its public twin. TXT is the default. The
permission check, snapshot refresh (signed-in only) and filename cleanup are shared.
`Content-Disposition` carries an ASCII `filename` and a UTF-8 `filename*`, so titles in any script
keep their name.

- **Markdown:** GitHub-flavoured, from `@tiptap/markdown`. Underline is written as `<u>`;
  alignment has no Markdown form and is dropped.
- **HTML:** a standalone, light, printable page from `@tiptap/static-renderer`, with inline styles.
  Images stay remote URLs. Responses carry `Content-Security-Policy: sandbox`.

## Limits

- If someone copies an uploaded image into a different article and the original article is
  deleted, or the image is removed from it for a week, the copy breaks.
- An image removed from an article that is never edited again stays in Cloudinary until the
  article is deleted, because the sweep runs only when a snapshot changes.
- Delivery URLs are public but unguessable, like any CDN image.
