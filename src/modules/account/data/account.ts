import "server-only";

import { cache } from "react";

import { accountRepository } from "@/modules/account/data/account-repository";
import { getDb } from "@/server/db/client";
import { requireSession } from "@/server/auth/session";

export const getAccount = cache(async () => {
  const session = await requireSession();
  return accountRepository(getDb()).load(session.user.id);
});
