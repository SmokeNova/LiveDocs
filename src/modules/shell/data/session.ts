import type { Person } from "@/modules/collaboration/types";

/**
 * Design-phase fixtures. These stand in for the signed-in session and the
 * workspace directory until Better Auth and the Postgres schema land; nothing
 * outside `data/` may assume they exist.
 */
export const CURRENT_USER: Person = {
  id: "u-sam",
  name: "Sam Reyes",
  email: "sam@reyes.dev",
  colorIndex: 4,
};

export const ANA: Person = {
  id: "u-ana",
  name: "Ana Flores",
  email: "ana@livedocs.dev",
  colorIndex: 1,
};

export const MARCUS: Person = {
  id: "u-marcus",
  name: "Marcus Chen",
  email: "marcus@livedocs.dev",
  colorIndex: 5,
};

export const PRIYA: Person = {
  id: "u-priya",
  name: "Priya Nair",
  email: "priya@livedocs.dev",
  colorIndex: 6,
};

export const JON: Person = {
  id: "u-jon",
  name: "Jon Tran",
  email: "jon@livedocs.dev",
  colorIndex: 3,
};

export const DIRECTORY: Person[] = [CURRENT_USER, ANA, MARCUS, PRIYA, JON];
