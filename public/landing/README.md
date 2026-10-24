# Landing page image

`editor-showcase.png` is the hero image on `/`. It is an unedited screenshot of the real app,
taken on 24 October 2026 from the local dev server.

- **What it shows:** the editor in a 1100 × 688 CSS-pixel window, captured at 2× and clipped to
  the top 620 CSS pixels (2200 × 1240 PNG) so the edge falls between paragraphs. 1100 is narrow
  enough to render the UI large in the hero and wide enough to keep Insights docked. The window
  is signed in as the article's owner, with the Insights rail open. The article "Release notes
  people actually read" was written for the screenshot; a second account, invited as an Editor,
  holds a live selection so its named caret and avatar appear.
- **Accounts:** both are throwaway accounts with invented names ("Amara Okafor", "Daniel Reyes")
  that were created in the development database only and deleted afterwards. No real person is
  shown.
- **How:** headless Chrome over the DevTools protocol, with the dev-only Next.js indicator and the
  Liveblocks badge hidden for the capture. Nothing was retouched or generated.
- **SHA-256:** `70f259e8c7091ed297546ea6255830a89cd03aab9ec51f501b8558364c25cfc0`.

Next.js serves resized WebP/AVIF copies through `next/image`. To refresh the image, recapture the
editor the same way after visible UI changes, clip between paragraphs, and update the hash above.
