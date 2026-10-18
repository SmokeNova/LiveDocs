import { ArticleRequestError } from "@/modules/articles/data/articles-client";

/** True when a request failed because the session ended; `SessionToasts` reports those. */
export const sessionEnded = (error: unknown) =>
  error instanceof ArticleRequestError && error.status === 401;
