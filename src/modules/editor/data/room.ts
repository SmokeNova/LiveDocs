import { FIXTURE_NOW } from "@/modules/articles/data/articles";
import { ANA, CURRENT_USER, MARCUS, PRIYA } from "@/modules/shell/data/session";

import type {
  ActivityEntry,
  Collaborator,
  CommentThread,
  Contribution,
  DocumentStat,
  OutlineItem,
} from "../types";

const minutesAgo = (minutes: number) => new Date(FIXTURE_NOW - minutes * 60_000).toISOString();

/** The three anchors the sample article highlights, keyed by thread id. */
export const THREAD_ANCHORS = {
  budget: "t1",
  merge: "t2",
  chatter: "t3",
} as const;

export const THREADS: CommentThread[] = [
  {
    id: "t1",
    author: ANA,
    createdAt: minutesAgo(120),
    anchorText: "the 80-millisecond budget",
    body: "Is 80 ms the number we are actually committing to? The p95 on the last relay test was closer to 120 ms on LTE.",
    resolved: false,
    replies: [
      {
        id: "t1-r1",
        author: CURRENT_USER,
        createdAt: minutesAgo(60),
        body: "Good catch — ",
        mention: "Marcus Chen",
        bodyAfterMention:
          " can you rerun the probe against the new relay before we lock this section?",
      },
    ],
  },
  {
    id: "t2",
    author: MARCUS,
    createdAt: minutesAgo(45),
    anchorText: "optimistic merge",
    body: "Worth linking the CRDT explainer here so new folks don't have to reverse-engineer this paragraph.",
    resolved: false,
    replies: [],
  },
  {
    id: "t3",
    author: PRIYA,
    createdAt: minutesAgo(1440),
    anchorText: "cursor chatter",
    body: "Do we throttle presence updates on mobile?",
    resolved: true,
    replies: [
      {
        id: "t3-r1",
        author: CURRENT_USER,
        createdAt: minutesAgo(1380),
        body: "Yes — 30 Hz on desktop, 12 Hz on mobile.",
      },
    ],
  },
];

export const COLLABORATORS: Collaborator[] = [
  { person: CURRENT_USER, role: "Owner", live: false },
  { person: ANA, role: "Editor", live: true },
  { person: MARCUS, role: "Editor", live: true },
  { person: PRIYA, role: "Commenter", live: false },
];

export const DOCUMENT_STATS: DocumentStat[] = [
  { key: "words", label: "Words", value: "742" },
  { key: "read", label: "Read", value: "3 min" },
  { key: "paragraphs", label: "Paras", value: "8" },
  { key: "headings", label: "Headings", value: "4" },
  { key: "links", label: "Links", value: "2" },
  { key: "code", label: "Code", value: "1" },
];

export const OUTLINE: OutlineItem[] = [
  { id: "o1", tag: "H1", text: "Latency is a design material", words: 742, depth: 0 },
  { id: "o2", tag: "H2", text: "The 80-millisecond budget", words: 214, depth: 1 },
  { id: "o3", tag: "H2", text: "Merging without asking", words: 268, depth: 1 },
  { id: "o4", tag: "H2", text: "What ships in Q3", words: 173, depth: 1 },
];

export const CONTRIBUTIONS: Contribution[] = [
  { person: CURRENT_USER, percentage: 61, isSelf: true },
  { person: ANA, percentage: 27, isSelf: false },
  { person: MARCUS, percentage: 12, isSelf: false },
];

export const ACTIVITY: ActivityEntry[] = [
  {
    id: "act1",
    actor: "Ana Flores",
    action: " edited ",
    target: "The 80-millisecond budget",
    at: minutesAgo(120),
    colorIndex: ANA.colorIndex,
  },
  {
    id: "act2",
    actor: "Marcus Chen",
    action: " commented on ",
    target: "optimistic merge",
    at: minutesAgo(45),
    colorIndex: MARCUS.colorIndex,
  },
  {
    id: "act3",
    actor: "Version saved",
    action: " automatically",
    at: minutesAgo(220),
    colorIndex: null,
  },
];

export const WORD_TARGET = { current: 742, target: 1000 };
