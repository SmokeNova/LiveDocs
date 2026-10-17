import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";

import { parseRuntimeEnv } from "../src/modules/auth/utils/env-schema";

async function main() {
  loadEnvConfig(process.cwd());
  const env = parseRuntimeEnv(process.env);
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 10_000,
  });
  try {
    // Validates connectivity AND every table this slice needs, without reading user data.
    await pool.query(
      'SELECT 1 FROM "user", "session", "account", "verification", "rate_limit", "user_profile", "articles", "article_documents", "article_shares", "notifications", "article_images" LIMIT 0',
    );
    await pool.query('SELECT email_status, emailed_at FROM "article_shares" LIMIT 0');
    console.log("Database connection, authentication, articles and sharing schemas are ready.");
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error(
    "Database check failed. Validate DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET, then run pnpm db:migrate.",
  );
  process.exitCode = 1;
});
