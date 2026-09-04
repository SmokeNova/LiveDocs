"use client";

import { CheckIcon } from "lucide-react";

import { RemoteCaret } from "@/modules/collaboration/components/remote-caret";
import { ANA, MARCUS } from "@/modules/shell/data/session";
import { cn } from "@/lib/utils";

import { CommentHighlight } from "./comment-highlight";
import { THREAD_ANCHORS } from "../data/room";

/**
 * The demo document. Content is hard-coded for the design pass — in the
 * functional build this region becomes the Tiptap editor and hydrates from the
 * Yjs sync stream, never over HTTP.
 */
function SampleArticle({ showPresence }: { showPresence: boolean }) {
  return (
    <>
      <h1 className="text-title text-paper mb-3 font-medium text-balance">
        Latency is a design material
      </h1>

      <p className="text-meta text-ash mb-6 flex flex-wrap items-center gap-2">
        <span>Sam Reyes</span>
        <span aria-hidden="true">·</span>
        <span>Edited just now</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tracking-[-0.013em] tabular-nums">742 words</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1">
          <CheckIcon aria-hidden="true" className="text-success size-2.5" strokeWidth={2.5} />
          Saved
        </span>
      </p>

      <p className="text-lead text-bone mb-6">
        Every collaborative editor makes the same promise: what you see is what everyone sees. The
        interesting design work lives in the milliseconds where that promise is technically false.
      </p>

      <h2 className="text-heading-lg text-paper mt-9 mb-2.5 font-medium">
        The 80-millisecond budget
      </h2>

      <p className="text-body text-mist mb-4">
        Human conversation tolerates roughly 200 ms of delay before it stops feeling live. Text is
        less forgiving. Once a keystroke takes longer than{" "}
        <CommentHighlight threadId={THREAD_ANCHORS.budget}>
          the 80-millisecond budget
        </CommentHighlight>{" "}
        we set for round-trip presence, co-writing collapses into turn-taking — people stop
        composing and start waiting.
      </p>

      <p className="text-body text-mist mb-4">
        So the budget is a design constraint, not an engineering vanity metric. It decides how often
        we broadcast cursor positions,{" "}
        <span className={cn(showPresence && "bg-collab-1/24")}>
          how aggressively we batch keystrokes
        </span>
        {showPresence ? <RemoteCaret name={ANA.name} colorIndex={ANA.colorIndex} /> : null} and
        which updates are allowed to be wrong for a frame.
      </p>

      <blockquote className="border-graphite text-body text-fog my-6 border-l-[3px] pl-4">
        Latency isn’t an implementation detail you hide. It’s a material you shape — like
        whitespace, or type.
      </blockquote>

      <h2 className="text-heading-lg text-paper mt-9 mb-2.5 font-medium">Merging without asking</h2>

      <p className="text-body text-mist mb-4">
        Two people typing into the same sentence should never see a dialog. Our{" "}
        <CommentHighlight threadId={THREAD_ANCHORS.merge}>optimistic merge</CommentHighlight>{" "}
        applies remote operations the moment they arrive, rebases local intent on top, and
        reconciles quietly inside{" "}
        <code className="text-bone rounded-sm bg-white/5 px-1.5 py-0.5 font-mono text-[0.875em] tracking-[-0.013em]">
          applyRemote()
        </code>{" "}
        — the writer never learns the word “conflict”.
      </p>

      <pre
        className={cn(
          "bg-carbon shadow-hairline my-6 overflow-x-auto rounded-xl p-4",
          "text-mist font-mono text-sm leading-relaxed tracking-[-0.013em]",
        )}
      >
        <code>
          <span className="text-violet-bright">const</span> room = client.
          <span className="text-collab-5">enter</span>(
          <span className="text-collab-3">&quot;article:a1&quot;</span>, {"{"}
          {"\n"} presence: {"{"} cursor: <span className="text-violet-bright">null</span> {"}"},
          {"\n"} throttle: <span className="text-collab-4">80</span>,{"   "}
          <span className="text-ash">{"// the budget, enforced"}</span>
          {"\n"}
          {"}"});
        </code>
      </pre>

      <p className="text-body text-mist mb-4">
        The rule generalises: prefer being briefly wrong to being visibly slow. Correct in the next
        frame,
        {showPresence ? (
          <RemoteCaret name={MARCUS.name} colorIndex={MARCUS.colorIndex} />
        ) : null}{" "}
        not in the next dialog.
      </p>

      <h2 className="text-heading-lg text-paper mt-9 mb-2.5 font-medium">What ships in Q3</h2>

      <ul className="text-body text-mist mb-4 list-disc pl-6">
        <li className="mb-2">Presence relay v2 — regional fan-out, measured p95 of 61 ms</li>
        <li className="mb-2">
          Comment anchors that survive heavy edits (see the{" "}
          <a
            href="#"
            className="text-violet-bright decoration-violet-bright/35 hover:text-violet-pale hover:decoration-violet-pale underline underline-offset-2"
          >
            interaction spec
          </a>
          )
        </li>
        <li className="mb-2">
          Throttled{" "}
          <CommentHighlight threadId={THREAD_ANCHORS.chatter}>cursor chatter</CommentHighlight> on
          mobile, capped at 12&nbsp;Hz
        </li>
      </ul>

      <p className="text-body text-mist">
        None of this is visible as a feature. All of it is visible as{" "}
        <strong className="text-paper font-strong">feel</strong> — and feel is the product.
      </p>
    </>
  );
}

export { SampleArticle };
