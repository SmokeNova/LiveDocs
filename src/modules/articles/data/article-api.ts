import "server-only";
import { articleHttp } from "@/modules/articles/data/article-http";
import { articlesFor } from "@/modules/articles/data/articles-server";
import { getVerifiedSession } from "@/server/auth/session";
import { getEnv } from "@/server/env";

export const handleArticleRequest = articleHttp({
  session: getVerifiedSession,
  service: articlesFor,
  origin: () => getEnv().BETTER_AUTH_URL,
});
