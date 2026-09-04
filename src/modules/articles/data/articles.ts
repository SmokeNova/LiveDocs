import { ANA, JON, MARCUS, PRIYA } from "@/modules/shell/data/session";

import type { ArticleListItem } from "../types";

/**
 * Design-phase fixtures. Timestamps are expressed as offsets from a fixed
 * epoch so relative labels stay stable between server render and hydration —
 * `Date.now()` at module scope would drift and cause a mismatch.
 */
export const FIXTURE_NOW = Date.UTC(2026, 8, 3, 12, 0, 0);

const minutesAgo = (minutes: number) => new Date(FIXTURE_NOW - minutes * 60_000).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);
const daysAgo = (days: number) => hoursAgo(days * 24);

export const FEATURED_ARTICLE_ID = "a1";

export const ARTICLES: ArticleListItem[] = [
  {
    id: "a1",
    title: "Latency is a design material",
    snippet:
      "Why an 80-millisecond budget shapes every surface of the editor, and what it costs to keep.",
    mine: true,
    role: "Owner",
    updatedAt: minutesAgo(0),
    createdAt: daysAgo(5),
    collaborators: [ANA, MARCUS, PRIYA],
    livePresence: 1,
  },
  {
    id: "a2",
    title: "Q3 planning: editor performance",
    snippet: "Frame budgets, input latency and the profiling work left before the beta.",
    mine: false,
    role: "Editor",
    updatedAt: hoursAgo(2),
    createdAt: daysAgo(9),
    collaborators: [JON],
    livePresence: null,
  },
  {
    id: "a3",
    title: "Onboarding rewrite — draft 2",
    snippet: "Second pass at the first-run flow. The empty state now writes with you.",
    mine: true,
    role: "Owner",
    updatedAt: daysAgo(1),
    createdAt: daysAgo(12),
    collaborators: [],
    livePresence: null,
  },
  {
    id: "a4",
    title: "Comment threads: interaction spec",
    snippet: "Anchoring, collision rules, and what resolve actually means.",
    mine: false,
    role: "Commenter",
    updatedAt: daysAgo(2),
    createdAt: daysAgo(16),
    collaborators: [PRIYA, ANA],
    livePresence: 6,
  },
  {
    id: "a5",
    title: "Weekly notes — Aug 25",
    snippet: "Presence throttling shipped. Mention emails land Thursday.",
    mine: true,
    role: "Owner",
    updatedAt: daysAgo(4),
    createdAt: daysAgo(4),
    collaborators: [],
    livePresence: null,
  },
  {
    id: "a6",
    title: "API pagination guidelines",
    snippet: "Cursor-based, 50 per page, and the three endpoints that break the rule.",
    mine: false,
    role: "Viewer",
    updatedAt: daysAgo(7),
    createdAt: daysAgo(30),
    collaborators: [JON, MARCUS],
    livePresence: null,
  },
  {
    id: "a7",
    title: "Design review checklist",
    snippet: "Twelve questions we ask before anything ships to the canary group.",
    mine: true,
    role: "Owner",
    updatedAt: daysAgo(14),
    createdAt: daysAgo(45),
    collaborators: [ANA],
    livePresence: null,
  },
  {
    id: "a8",
    title: "Mobile presence explorations",
    snippet: "How much cursor chatter can a phone screen take before it reads as noise?",
    mine: false,
    role: "Editor",
    updatedAt: daysAgo(21),
    createdAt: daysAgo(60),
    collaborators: [MARCUS, PRIYA, JON],
    livePresence: null,
  },
];

export function findArticle(articleId: string): ArticleListItem | undefined {
  return ARTICLES.find((article) => article.id === articleId);
}
