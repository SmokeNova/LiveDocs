import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createAuth } from "@/modules/auth/data/auth-config";
import { accountRepository } from "@/modules/account/data/account-repository";
import { account, session, user } from "@/server/db/auth-schema";

const origin = "http://localhost:3000";
const password = "a long test passphrase";

describe("PostgreSQL authentication and accounts", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  const auth = createAuth(db, {
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: "a-test-only-secret-that-is-long-enough-for-auth",
  });
  const repository = accountRepository(db);
  let cookie = "";
  let userId = "";
  let otherUserId = "";

  async function request(
    path: string,
    body?: unknown,
    sessionCookie = "",
    ip = "192.0.2.1",
    requestOrigin = origin,
  ) {
    const headers: Record<string, string> = { origin: requestOrigin, "x-forwarded-for": ip };
    if (body) headers["content-type"] = "application/json";
    if (sessionCookie) headers.cookie = sessionCookie;
    return auth.handler(
      new Request(`${origin}/api/auth${path}`, {
        method: body ? "POST" : "GET",
        headers,
        body: body ? JSON.stringify(body) : undefined,
      }),
    );
  }

  beforeAll(async () => {
    // Apply exactly the committed SQL using the real PostgreSQL migration runner.
    await migrate(db, { migrationsFolder: "./drizzle" });
  });
  afterAll(async () => {
    await postgres.close();
  });

  it("registers an unverified account, stores Argon2id, and sets an HttpOnly cookie", async () => {
    const response = await request("/sign-up/email", {
      name: "Test Writer",
      email: "writer@example.com",
      password,
    });
    expect(response.status).toBe(200);
    const data = await response.json();
    userId = data.user.id;
    expect(data.user.emailVerified).toBe(false);
    const header = response.headers.get("set-cookie")!;
    expect(header).toContain("HttpOnly");
    expect(header.toLowerCase()).toContain("samesite=lax");
    cookie = header.split(";")[0];
    const [credential] = await db.select().from(account).where(eq(account.userId, userId));
    expect(credential.password).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(credential.password).not.toContain(password);
  });

  it("resolves a persisted session from a new auth instance and rejects forged tokens", async () => {
    const freshAuth = createAuth(db, {
      BETTER_AUTH_URL: origin,
      BETTER_AUTH_SECRET: "a-test-only-secret-that-is-long-enough-for-auth",
    });
    const response = await freshAuth.handler(
      new Request(`${origin}/api/auth/get-session`, { headers: { cookie } }),
    );
    expect((await response.json()).user.id).toBe(userId);
    expect(
      await (await request("/get-session", undefined, "livedocs.session_token=forged")).json(),
    ).toBeNull();
    expect(await (await request("/get-session")).json()).toBeNull();
  });

  it("returns the same login error for an unknown account and a wrong password", async () => {
    const wrong = await request("/sign-in/email", {
      email: "writer@example.com",
      password: "another wrong passphrase",
    });
    const missing = await request("/sign-in/email", { email: "missing@example.com", password });
    expect(wrong.status).toBe(401);
    expect(missing.status).toBe(401);
    expect((await wrong.json()).code).toBe((await missing.json()).code);
  });

  it("rejects duplicate registration and short passwords", async () => {
    const duplicate = await request(
      "/sign-up/email",
      { name: "Another", email: "writer@example.com", password },
      "",
      "192.0.2.2",
    );
    expect(duplicate.status).toBeGreaterThanOrEqual(400);
    const short = await request(
      "/sign-up/email",
      { name: "Short", email: "short@example.com", password: "short" },
      "",
      "192.0.2.3",
    );
    expect(short.status).toBeGreaterThanOrEqual(400);
    expect(await db.select().from(user).where(eq(user.email, "short@example.com"))).toHaveLength(0);
  });

  it("persists profile and preferences without modifying another account", async () => {
    const response = await request(
      "/sign-up/email",
      { name: "Other Writer", email: "other@example.com", password },
      "",
      "192.0.2.4",
    );
    expect(response.status).toBe(200);
    otherUserId = (await response.json()).user.id;
    const initial = await repository.load(userId);
    expect(initial.spellcheck).toBe(true);
    await repository.save(userId, {
      name: "Updated Writer",
      spellcheck: false,
      editorWidth: "wide",
    });
    expect(await repository.load(userId)).toMatchObject({
      name: "Updated Writer",
      spellcheck: false,
      editorWidth: "wide",
    });
    expect((await (await request("/get-session", undefined, cookie)).json()).user.name).toBe(
      "Updated Writer",
    );
    expect(await repository.load(otherUserId)).toMatchObject({
      name: "Other Writer",
      spellcheck: true,
      editorWidth: "comfortable",
    });
    await expect(
      repository.save(userId, {
        userId: otherUserId,
        name: "Hijacked",
        spellcheck: false,
        editorWidth: "wide",
      }),
    ).rejects.toThrow();
    await expect(
      repository.save(userId, { name: " ", spellcheck: false, editorWidth: "wide" }),
    ).rejects.toThrow();
  });

  it("rejects cross-origin authenticated mutations", async () => {
    const response = await request(
      "/update-user",
      { name: "Forged change" },
      cookie,
      "192.0.2.5",
      "https://attacker.example",
    );
    expect(response.status).toBe(403);
    expect((await repository.load(userId)).name).toBe("Updated Writer");
  });

  it("rejects cross-origin first-login requests and invalid names at the API", async () => {
    expect(
      (
        await request(
          "/sign-in/email",
          { email: "writer@example.com", password },
          "",
          "192.0.2.6",
          "https://attacker.example",
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await request(
          "/sign-up/email",
          { name: " ", email: "empty@example.com", password },
          "",
          "192.0.2.7",
        )
      ).status,
    ).toBe(400);
    expect(
      (await request("/update-user", { name: "x".repeat(81) }, cookie, "192.0.2.8")).status,
    ).toBe(400);
  });

  it("enforces the shared database login rate limit across auth instances", async () => {
    for (let i = 0; i < 5; i++) {
      const result = await request(
        "/sign-in/email",
        { email: "writer@example.com", password: "wrong password again" },
        "",
        "192.0.2.10",
      );
      expect(result.status).toBe(401);
    }
    const freshAuth = createAuth(db, {
      BETTER_AUTH_URL: origin,
      BETTER_AUTH_SECRET: "a-test-only-secret-that-is-long-enough-for-auth",
    });
    const blocked = await freshAuth.handler(
      new Request(`${origin}/api/auth/sign-in/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin, "x-forwarded-for": "192.0.2.10" },
        body: JSON.stringify({ email: "writer@example.com", password }),
      }),
    );
    expect(blocked.status).toBe(429);
  });

  it("rejects emails that cannot be entered into the login form", async () => {
    const email = `${"w".repeat(64)}@${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.com`;
    const response = await request(
      "/sign-up/email",
      { name: "Long Email", email, password },
      "",
      "192.0.2.30",
    );
    expect(response.status).toBe(400);
    expect(await db.select().from(user).where(eq(user.email, email))).toHaveLength(0);
    expect((await request("/sign-in/email", { email, password }, "", "192.0.2.31")).status).toBe(
      400,
    );
  });

  it("enforces the login limit when requests arrive concurrently", async () => {
    const responses = await Promise.all(
      Array.from({ length: 8 }, () =>
        request(
          "/sign-in/email",
          { email: "writer@example.com", password: "wrong password again" },
          "",
          "192.0.2.40",
        ),
      ),
    );
    expect(responses.filter((response) => response.status === 401)).toHaveLength(5);
    expect(responses.filter((response) => response.status === 429)).toHaveLength(3);
  });

  it("uses host-only Secure cookies on HTTPS and rejects expired sessions", async () => {
    const secureOrigin = "https://livedocs.example";
    const secureAuth = createAuth(db, {
      BETTER_AUTH_URL: secureOrigin,
      BETTER_AUTH_SECRET: "a-test-only-secret-that-is-long-enough-for-auth",
    });
    const response = await secureAuth.handler(
      new Request(`${secureOrigin}/api/auth/sign-in/email`, {
        method: "POST",
        headers: {
          origin: secureOrigin,
          "content-type": "application/json",
          "x-forwarded-for": "192.0.2.50",
        },
        body: JSON.stringify({ email: "writer@example.com", password }),
      }),
    );
    expect(response.status).toBe(200);
    const header = response.headers.get("set-cookie")!;
    expect(header).toContain("__Secure-livedocs.session_token=");
    expect(header).toContain("; Secure");
    expect(header).not.toMatch(/; Domain=/i);
    const secureCookie = header.split(";")[0];
    const sessionRequest = () =>
      secureAuth.handler(
        new Request(`${secureOrigin}/api/auth/get-session`, { headers: { cookie: secureCookie } }),
      );
    expect((await (await sessionRequest()).json()).user.id).toBe(userId);
    await db
      .update(session)
      .set({ expiresAt: new Date(0) })
      .where(eq(session.userId, userId));
    expect(await (await sessionRequest()).json()).toBeNull();
  });

  it("logs in successfully, signs out, and invalidates a replayed session cookie", async () => {
    const response = await request(
      "/sign-in/email",
      { email: "writer@example.com", password },
      "",
      "192.0.2.20",
    );
    expect(response.status).toBe(200);
    const loginCookie = response.headers.get("set-cookie")!.split(";")[0];
    expect((await (await request("/get-session", undefined, loginCookie)).json()).user.id).toBe(
      userId,
    );
    expect((await request("/sign-out", {}, loginCookie)).status).toBe(200);
    expect(await (await request("/get-session", undefined, loginCookie)).json()).toBeNull();
  });
});
