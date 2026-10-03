import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { getEnv } from "@/server/env";

let database: ReturnType<typeof drizzle> | undefined;

/** Lazy initialization lets builds and public auth pages render without secrets. */
export function getDb() {
  if (!database) {
    const pool = new Pool({
      connectionString: getEnv().DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on("error", () => console.error("An idle database connection failed."));
    if (process.env.VERCEL) attachDatabasePool(pool);
    database = drizzle(pool);
  }
  return database;
}
