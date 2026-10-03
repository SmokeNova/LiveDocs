import "server-only";

import { parseRuntimeEnv } from "@/modules/auth/utils/env-schema";

export function getEnv() {
  return parseRuntimeEnv(process.env);
}
