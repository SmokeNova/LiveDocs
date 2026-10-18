import type { PresenceColorIndex } from "@/modules/collaboration/types";
import type { StoryStep } from "@/modules/landing/types";

/** The illustrated people. Invented for the demonstration, never real accounts. */
export const DEMO_PEOPLE = {
  you: { name: "You", initials: "Y", colorIndex: 1 as PresenceColorIndex },
  sam: { name: "Sam", initials: "S", colorIndex: 4 as PresenceColorIndex },
} as const;

export const DEMO_TITLE = "What the tide leaves behind";
export const DEMO_OPENING =
  "Every morning the beach is rewritten. Kelp, sea glass worn smooth, a single blue glove: the tide edits without asking.";
/** The phrase your caret has selected in the illustration. */
export const DEMO_SELECTION = "sea glass worn smooth";
export const DEMO_REPLY =
  "We started walking the shoreline at six to write down what came in overnight, before anyone else could tidy it away.";

export const STORY_STEPS: StoryStep[] = [
  {
    id: "draft",
    title: "Start a draft",
    body: "Give it a title and start writing. An article stays private until you share it, and every word is saved as you type.",
  },
  {
    id: "invite",
    title: "Invite people",
    body: "Add someone by email as an Editor or a Viewer. If they don’t have an account yet, the invitation waits for them and opens the article when they sign up.",
  },
  {
    id: "together",
    title: "Write at the same time",
    body: "Editors can type in the same paragraph without getting in each other’s way. Every cursor carries a name, so you always know who is writing what. Viewers watch the changes arrive.",
  },
  {
    id: "link",
    title: "Share a read-only link",
    body: "When it’s ready, turn on the public link. Anyone with it can read the article without an account, and only the people you invited can change it.",
  },
  {
    id: "download",
    title: "Take it with you",
    body: "Download any article as plain text, Markdown or HTML whenever you want your own copy.",
  },
];

export const DETAILS = [
  {
    title: "Insights",
    body: "Word count, reading time and an outline of your headings that you can click through, updated as you write.",
  },
  {
    title: "Images",
    body: "Paste, drop or pick an image. It uploads while you keep typing and lands where you put it.",
  },
  {
    title: "Search",
    body: "Find any article you own or can open from anywhere in the app with ⌘K, or Ctrl K on Windows.",
  },
  {
    title: "Notifications",
    body: "See when someone shares an article with you or changes what you can do with it.",
  },
];
