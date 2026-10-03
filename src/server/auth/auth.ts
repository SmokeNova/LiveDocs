import "server-only";

import { createAuth } from "@/modules/auth/data/auth-config";
import { getDb } from "@/server/db/client";
import { getEnv } from "@/server/env";

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  return (auth ??= createAuth(getDb(), getEnv()));
}
