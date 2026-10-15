import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import {
  legacyManifestSchema,
  backfillLegacyVerification,
} from "../src/modules/auth/data/legacy-verification";

async function main() {
  loadEnvConfig(process.cwd());
  const [mode, file] = process.argv.slice(2);
  if (!["preview", "apply"].includes(mode) || !file)
    throw new Error(
      "Usage: pnpm exec tsx scripts/legacy-verification.ts preview|apply <reviewed-private-manifest.json>",
    );
  const manifest = legacyManifestSchema.parse(JSON.parse(await readFile(file, "utf8")));
  const connection = new URL(process.env.DATABASE_MIGRATION_URL!);
  const target = createHash("sha256")
    .update(`${connection.hostname}${connection.pathname}`)
    .digest("hex");
  if (manifest.target !== target) throw new Error("This manifest belongs to a different database.");
  const pool = new Pool({ connectionString: connection.toString(), max: 1 });
  try {
    const preview = await pool.query(
      'select id, created_at, email_verified from "user" where id = ANY($1::text[]) order by id',
      [manifest.ids],
    );
    console.log(JSON.stringify({ cutoff: manifest.cutoff, selected: preview.rows }));
    if (mode === "apply")
      console.log(
        JSON.stringify({ updated: await backfillLegacyVerification(drizzle(pool), manifest) }),
      );
  } finally {
    await pool.end();
  }
}
main().catch((error) => {
  console.error(
    error instanceof Error
      ? error.message.replace(/postgres(?:ql)?:\/\/\S+/g, "[private database]")
      : "Legacy backfill failed.",
  );
  process.exitCode = 1;
});
