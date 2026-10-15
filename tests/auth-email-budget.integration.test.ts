import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { reserveAuthEmailRequest } from "@/modules/auth/data/auth-email-budget";
import { rateLimit } from "@/server/db/auth-schema";

describe("database-backed authentication email budgets", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  const now = Date.parse("2026-10-12T12:00:00Z");
  beforeAll(() => migrate(db, { migrationsFolder: "./drizzle" }));
  beforeEach(() => db.delete(rateLimit));
  afterAll(() => postgres.close());
  it("serializes concurrent requests for one recipient and rolls back failed reservations", async () => {
    const result = await Promise.allSettled(
      Array.from({ length: 4 }, () =>
        reserveAuthEmailRequest(db, "verification_otp", "recipient-digest", now),
      ),
    );
    expect(result.filter((value) => value.status === "fulfilled")).toHaveLength(1);
    const rows = await db.select().from(rateLimit);
    expect(rows).toHaveLength(4);
    expect(rows.every((row) => row.count === 1)).toBe(true);
  });
  it("enforces hourly limits across cooldown expiry and resets the window", async () => {
    for (let i = 0; i < 3; i++)
      await reserveAuthEmailRequest(db, "password_reset", "hourly-digest", now + i * 60_000);
    await expect(
      reserveAuthEmailRequest(db, "password_reset", "hourly-digest", now + 180_000),
    ).rejects.toMatchObject({ statusCode: 429 });
    await expect(
      reserveAuthEmailRequest(db, "password_reset", "hourly-digest", now + 3_600_000),
    ).resolves.toBeUndefined();
  });
  it("enforces global daily limits without taking a recipient slot on failure", async () => {
    await db
      .insert(rateLimit)
      .values({ id: "daily", key: "auth-mail:day:2026-10-12", count: 80, lastRequest: now });
    await expect(
      reserveAuthEmailRequest(db, "verification_otp", "fresh-digest", now),
    ).rejects.toMatchObject({ statusCode: 429 });
    expect(await db.select().from(rateLimit)).toHaveLength(1);
    await expect(
      reserveAuthEmailRequest(db, "verification_otp", "fresh-digest", now + 86_400_000),
    ).resolves.toBeUndefined();
  });
  it("enforces global monthly limits across both email types", async () => {
    await db
      .insert(rateLimit)
      .values({ id: "monthly", key: "auth-mail:month:2026-10", count: 2400, lastRequest: now });
    for (const kind of ["password_reset", "verification_otp"] as const) {
      await expect(reserveAuthEmailRequest(db, kind, "fresh-digest", now)).rejects.toMatchObject({
        statusCode: 429,
      });
    }
    expect(await db.select().from(rateLimit)).toHaveLength(1);
  });
  it("prunes only old app calendar buckets, preserving Better Auth and active budgets", async () => {
    await db.insert(rateLimit).values([
      { id: "auth", key: "native-auth-budget", count: 2, lastRequest: 0 },
      { id: "old", key: "auth-mail:day:2026-01-01", count: 50, lastRequest: 0 },
    ]);
    await reserveAuthEmailRequest(db, "verification_otp", "prune-digest", now);
    expect(
      await db.select().from(rateLimit).where(eq(rateLimit.key, "native-auth-budget")),
    ).toHaveLength(1);
    expect(await db.select().from(rateLimit).where(eq(rateLimit.id, "old"))).toHaveLength(0);
  });
});
