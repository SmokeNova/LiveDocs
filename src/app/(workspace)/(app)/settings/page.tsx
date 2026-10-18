import type { Metadata } from "next";

import { articleRepository } from "@/modules/articles/data/article-repository";
import { SettingsPage } from "@/modules/settings/components/settings-page";
import { requireSession } from "@/server/auth/session";
import { getDb } from "@/server/db/client";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function Page() {
  const session = await requireSession("/settings");
  // Shown in the delete-account confirmation, so people know what they're removing.
  const ownedArticles = await articleRepository(getDb()).countOwned(session.user.id);
  return (
    <div className="mx-auto w-full max-w-250">
      <SettingsPage ownedArticles={ownedArticles} />
    </div>
  );
}
