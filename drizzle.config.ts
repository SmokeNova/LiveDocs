import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd());

// Generating SQL is offline. Applying it requires db:migrate and an explicit URL.
export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/server/db/auth-schema.ts", "./src/server/db/schema.ts"],
  out: "./drizzle",
  strict: true,
});
