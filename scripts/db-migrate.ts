import { loadEnvConfig } from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

async function main() {
  loadEnvConfig(process.cwd());
  const connectionString = process.env.DATABASE_MIGRATION_URL;
  if (!connectionString || !/^postgres(?:ql)?:\/\//.test(connectionString)) {
    throw new Error(
      "Set DATABASE_MIGRATION_URL to the Neon direct connection string. See .env.example.",
    );
  }
  const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
    console.log("Database migrations applied.");
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error(
    "Migration failed. Check DATABASE_MIGRATION_URL, network access and the committed migration files.",
  );
  process.exitCode = 1;
});
