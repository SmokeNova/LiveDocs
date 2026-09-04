import { FIXTURE_NOW } from "@/modules/articles/data/articles";

import { ANA, JON, MARCUS, PRIYA } from "./session";
import type { WorkspaceNotification } from "../types";

const hoursAgo = (hours: number) => new Date(FIXTURE_NOW - hours * 3_600_000).toISOString();

export const NOTIFICATIONS: WorkspaceNotification[] = [
  {
    id: "n1",
    kind: "mention",
    actor: ANA,
    action: " mentioned you in ",
    articleId: "a1",
    articleTitle: "Latency is a design material",
    quote: "Is 80 ms the number we are actually committing to?",
    createdAt: hoursAgo(2),
    read: false,
  },
  {
    id: "n2",
    kind: "comment",
    actor: MARCUS,
    action: " commented on ",
    articleId: "a1",
    articleTitle: "Latency is a design material",
    quote: "Worth linking the CRDT explainer here…",
    createdAt: hoursAgo(0.75),
    read: false,
  },
  {
    id: "n3",
    kind: "invite",
    actor: PRIYA,
    action: " invited you to ",
    articleId: "a4",
    articleTitle: "Comment threads: interaction spec",
    createdAt: hoursAgo(24),
    read: true,
  },
  {
    id: "n4",
    kind: "resolved",
    actor: JON,
    action: " resolved a thread in ",
    articleId: "a2",
    articleTitle: "Q3 planning: editor performance",
    createdAt: hoursAgo(48),
    read: true,
  },
];
