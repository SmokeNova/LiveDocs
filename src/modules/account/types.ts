export type Account = {
  id: string;
  name: string;
  email: string;
  /** The profile photo's delivery URL, or null to show initials. */
  image: string | null;
  spellcheck: boolean;
};
