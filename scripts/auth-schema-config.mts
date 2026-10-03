import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { createAuth } from "../src/modules/auth/data/auth-config";

// Schema generation needs configuration, not a live database or real secrets.
export const auth = createAuth(drizzle(new Pool()), {
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
});
