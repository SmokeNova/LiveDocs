import { ANA, MARCUS } from "@/modules/shell/data/session";

import { THREAD_ANCHORS } from "./room";

/**
 * Static seed content for the design-phase editor. Tiptap owns this document
 * after initialization; persistence and realtime synchronization come later.
 */
export const SAMPLE_ARTICLE_CONTENT = `
  <p data-variant="lead">
    Every collaborative editor makes the same promise: what you see is what everyone sees. The
    interesting design work lives in the milliseconds where that promise is technically false.
  </p>

  <h2>The 80-millisecond budget</h2>

  <p>
    Human conversation tolerates roughly 200 ms of delay before it stops feeling live. Text is
    less forgiving. Once a keystroke takes longer than
    <mark data-comment-thread="${THREAD_ANCHORS.budget}" data-comment-status="active">the 80-millisecond budget</mark>
    we set for round-trip presence, co-writing collapses into turn-taking — people stop composing
    and start waiting.
  </p>

  <p>
    So the budget is a design constraint, not an engineering vanity metric. It decides how often
    we broadcast cursor positions,
    <span data-presence-highlight="${ANA.colorIndex}">how aggressively we batch keystrokes</span><span
      data-remote-caret="true"
      data-name="${ANA.name}"
      data-color-index="${ANA.colorIndex}"
    ></span>
    and which updates are allowed to be wrong for a frame.
  </p>

  <blockquote>
    Latency isn’t an implementation detail you hide. It’s a material you shape — like whitespace,
    or type.
  </blockquote>

  <h2>Merging without asking</h2>

  <p>
    Two people typing into the same sentence should never see a dialog. Our
    <mark data-comment-thread="${THREAD_ANCHORS.merge}" data-comment-status="default">optimistic merge</mark>
    applies remote operations the moment they arrive, rebases local intent on top, and reconciles
    quietly inside <code>applyRemote()</code> — the writer never learns the word “conflict”.
  </p>

  <pre><code>const room = client.enter("article:a1", {
  presence: { cursor: null },
  throttle: 80, // the budget, enforced
});</code></pre>

  <p>
    The rule generalises: prefer being briefly wrong to being visibly slow. Correct in the next
    frame,<span
      data-remote-caret="true"
      data-name="${MARCUS.name}"
      data-color-index="${MARCUS.colorIndex}"
    ></span>
    not in the next dialog.
  </p>

  <h2>What ships in Q3</h2>

  <ul>
    <li>Presence relay v2 — regional fan-out, measured p95 of 61 ms</li>
    <li>
      Comment anchors that survive heavy edits (see the
      <a href="/articles/a4">interaction spec</a>)
    </li>
    <li>
      Throttled
      <mark data-comment-thread="${THREAD_ANCHORS.chatter}" data-comment-status="hidden">cursor chatter</mark>
      on mobile, capped at 12&nbsp;Hz
    </li>
  </ul>

  <p>
    None of this is visible as a feature. All of it is visible as <strong>feel</strong> — and feel is
    the product.
  </p>
`;

export const BLANK_ARTICLE_CONTENT = "<p></p>";
