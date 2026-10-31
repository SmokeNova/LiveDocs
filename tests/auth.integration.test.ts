import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createAuth } from "@/modules/auth/data/auth-config";
import { accountRepository } from "@/modules/account/data/account-repository";
import { account, session, user, verification } from "@/server/db/auth-schema";
import type { AuthEmailSender } from "@/modules/auth/types";

const origin = "http://localhost:3000";
const password = "a long test passphrase";

describe("PostgreSQL authentication and accounts", () => {
  const postgres = new PGlite();
  const db = drizzle(postgres);
  const codes = new Map<string, string>();
  const resetLinks = new Map<string, string>();
  const mail: AuthEmailSender = {
    reserveRequest: async () => {},
    sendVerificationOtp: async (email, otp) => {
      codes.set(email, otp);
    },
    sendPasswordReset: async (email, url) => {
      resetLinks.set(email, url);
    },
  };
  const verifiedUsers: string[] = [];
  const auth = createAuth(
    db,
    {
      BETTER_AUTH_URL: origin,
      BETTER_AUTH_SECRET: "a-test-only-secret-that-is-long-enough-for-auth",
    },
    mail,
    undefined,
    async (id) => {
      verifiedUsers.push(id);
    },
  );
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

  it("registers an unverified account, then verification signs in and runs the claim hook", async () => {
    const response = await request("/sign-up/email", {
      name: "Test Writer",
      email: "writer@example.com",
      password,
    });
    expect(response.status).toBe(200);
    const data = await response.json();
    userId = data.user.id;
    expect(data.user.emailVerified).toBe(false);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(data.token).toBeNull();
    expect(codes.get("writer@example.com")).toMatch(/^\d{6}$/);
    const [proof] = await db
      .select()
      .from(verification)
      .where(eq(verification.identifier, "email-verification-otp-writer@example.com"));
    expect(proof.value).not.toContain(codes.get("writer@example.com"));
    expect(await db.select().from(session).where(eq(session.userId, userId))).toHaveLength(0);
    const blocked = await request(
      "/sign-in/email",
      { email: "writer@example.com", password },
      "",
      "192.0.2.100",
    );
    expect(blocked.status).toBe(403);
    expect((await blocked.json()).code).toBe("EMAIL_NOT_VERIFIED");
    const verified = await request("/email-otp/verify-email", {
      email: "writer@example.com",
      otp: codes.get("writer@example.com"),
    });
    expect(verified.status).toBe(200);
    // Verification signs the new account in, after activating any pending invitations.
    expect(verified.headers.get("set-cookie")).toContain("livedocs.session_token=");
    expect(verifiedUsers).toEqual([userId]);
    const login = await request(
      "/sign-in/email",
      { email: "writer@example.com", password },
      "",
      "192.0.2.101",
    );
    expect(login.status).toBe(200);
    const header = login.headers.get("set-cookie")!;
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

  it("says an email already has an account, in any case, and rejects short passwords", async () => {
    for (const email of ["writer@example.com", "Writer@Example.com"]) {
      const duplicate = await request(
        "/sign-up/email",
        { name: "Another", email, password },
        "",
        "192.0.2.2",
      );
      expect(duplicate.status).toBe(422);
      expect((await duplicate.json()).code).toBe("USER_ALREADY_EXISTS");
    }
    expect(await db.select().from(user).where(eq(user.email, "writer@example.com"))).toHaveLength(
      1,
    );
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
    });
    expect(await repository.load(userId)).toEqual({
      id: userId,
      name: "Updated Writer",
      email: expect.any(String),
      image: null,
      spellcheck: false,
    });
    expect((await (await request("/get-session", undefined, cookie)).json()).user.name).toBe(
      "Updated Writer",
    );
    expect(await repository.load(otherUserId)).toMatchObject({
      name: "Other Writer",
      spellcheck: true,
    });
    await expect(
      repository.save(userId, {
        userId: otherUserId,
        name: "Hijacked",
        spellcheck: false,
      }),
    ).rejects.toThrow();
    await expect(repository.save(userId, { name: " ", spellcheck: false })).rejects.toThrow();
    // The width preference is gone; an old client that still sends it is refused, not ignored.
    await expect(
      repository.save(userId, { name: "Writer", spellcheck: false, editorWidth: "wide" }),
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

  it("sets photos only through the photo route, never sign-up or profile updates", async () => {
    const image = "https://tracker.example/p.png";
    const update = await request("/update-user", { image }, cookie, "192.0.2.11");
    expect(update.status).toBe(400);
    expect((await update.json()).code).toBe("INVALID_PHOTO");
    const signUp = await request(
      "/sign-up/email",
      { name: "Photo Writer", email: "photo@example.com", password, image },
      "",
      "192.0.2.12",
    );
    expect((await signUp.json()).code).toBe("INVALID_PHOTO");
    const rows = await db.select({ image: user.image }).from(user);
    expect(rows.some((row) => row.image === image)).toBe(false);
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

  let nextIp = 110;
  const edgeRequest = (path: string, body?: unknown, cookie = "") =>
    request(path, body, cookie, `192.0.2.${nextIp++}`);
  async function register(email: string) {
    const response = await edgeRequest("/sign-up/email", { name: "Edge Writer", email, password });
    expect(response.status).toBe(200);
    return (await response.json()).user.id as string;
  }

  it("rejects expired OTPs and leaves the account unverified", async () => {
    const email = "expired@example.com";
    const id = await register(email);
    await db
      .update(verification)
      .set({ expiresAt: new Date(0) })
      .where(eq(verification.identifier, `email-verification-otp-${email}`));
    expect(
      (await edgeRequest("/email-otp/verify-email", { email, otp: codes.get(email) })).status,
    ).toBe(400);
    expect((await db.select().from(user).where(eq(user.id, id)))[0].emailVerified).toBe(false);
  });

  it("rotates resend codes, rejects the old one and consumes the new code once", async () => {
    const email = "rotate@example.com";
    await register(email);
    const original = codes.get(email);
    expect(
      (await edgeRequest("/email-otp/send-verification-otp", { email, type: "email-verification" }))
        .status,
    ).toBe(200);
    const newest = codes.get(email);
    expect(newest).not.toBe(original);
    expect((await edgeRequest("/email-otp/verify-email", { email, otp: original })).status).toBe(
      400,
    );
    expect((await edgeRequest("/email-otp/verify-email", { email, otp: newest })).status).toBe(200);
    expect((await edgeRequest("/email-otp/verify-email", { email, otp: newest })).status).toBe(400);
  });

  it("locks an OTP after five wrong attempts, including requests from different IPs", async () => {
    const email = "attempts@example.com";
    const id = await register(email);
    const real = codes.get(email);
    const wrong = real === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++)
      expect((await edgeRequest("/email-otp/verify-email", { email, otp: wrong })).status).toBe(
        400,
      );
    // The fifth wrong try uses the code up, and says so straight away. Better Auth keeps the
    // endpoint's status when an after hook replaces the error; clients read the code.
    const last = await edgeRequest("/email-otp/verify-email", { email, otp: wrong });
    expect(last.status).toBe(400);
    expect((await last.json()).code).toBe("TOO_MANY_ATTEMPTS");
    const locked = await edgeRequest("/email-otp/verify-email", { email, otp: real });
    expect(locked.status).toBe(403);
    expect((await locked.json()).code).toBe("TOO_MANY_ATTEMPTS");
    expect((await db.select().from(user).where(eq(user.id, id)))[0].emailVerified).toBe(false);
  });

  it("binds OTPs to an email address and blocks cross-origin verification", async () => {
    const email = "bound@example.com";
    await register(email);
    const otp = codes.get(email);
    expect(
      (await edgeRequest("/email-otp/verify-email", { email: "different@example.com", otp }))
        .status,
    ).toBe(400);
    expect(
      (
        await request(
          "/email-otp/verify-email",
          { email, otp },
          "",
          "192.0.2.201",
          "https://attacker.example",
        )
      ).status,
    ).toBe(403);
    expect((await edgeRequest("/email-otp/verify-email", { email, otp })).status).toBe(200);
  });

  it("does not create an account when an unknown email requests verification or recovery", async () => {
    const email = "absent@example.com";
    expect(
      (await edgeRequest("/email-otp/send-verification-otp", { email, type: "email-verification" }))
        .status,
    ).toBe(200);
    expect(codes.has(email)).toBe(false);
    const recovery = await edgeRequest("/request-password-reset", {
      email,
      redirectTo: `${origin}/reset-password`,
    });
    expect(recovery.status).toBe(200);
    expect(resetLinks.has(email)).toBe(false);
    expect(await db.select().from(user).where(eq(user.email, email))).toHaveLength(0);
  });

  it("disables alternative OTP sign-in, recovery and email-change endpoints", async () => {
    for (const path of [
      "/sign-in/email-otp",
      "/email-otp/request-password-reset",
      "/email-otp/reset-password",
      "/email-otp/request-email-change",
      "/email-otp/change-email",
      "/email-otp/check-verification-otp",
      "/send-verification-email",
    ]) {
      expect(
        (
          await edgeRequest(path, {
            email: "writer@example.com",
            otp: "123456",
            type: "email-verification",
            password,
          })
        ).status,
      ).toBe(404);
    }
    expect(
      (
        await edgeRequest("/email-otp/send-verification-otp", {
          email: "writer@example.com",
          type: "sign-in",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await edgeRequest("/email-otp/send-verification-otp", {
          email: "writer@example.com",
          type: "forget-password",
        })
      ).status,
    ).toBe(400);
  });

  it("restricts password reset callbacks to the local reset page and safe workspace destinations", async () => {
    for (const redirectTo of [
      "https://attacker.example/reset-password",
      `${origin}/articles`,
      "//attacker.example/reset-password",
    ]) {
      expect([400, 403]).toContain(
        (await edgeRequest("/request-password-reset", { email: "writer@example.com", redirectTo }))
          .status,
      );
    }
    expect(
      (
        await edgeRequest("/request-password-reset", {
          email: "writer@example.com",
          redirectTo: `${origin}/reset-password?next=https://attacker.example`,
        })
      ).status,
    ).toBe(200);
    const callback = new URL(
      new URL(resetLinks.get("writer@example.com")!).searchParams.get("callbackURL")!,
    );
    expect(callback.searchParams.get("next")).toBe("/articles");
  });

  it("resets a password once, revokes existing sessions and invalidates other reset links", async () => {
    const email = "recover@example.com";
    const id = await register(email);
    expect(
      (await edgeRequest("/email-otp/verify-email", { email, otp: codes.get(email) })).status,
    ).toBe(200);
    const login = await edgeRequest("/sign-in/email", { email, password });
    const previousCookie = login.headers.get("set-cookie")!.split(";")[0];
    await edgeRequest("/request-password-reset", {
      email,
      redirectTo: `${origin}/reset-password?next=/settings`,
    });
    const first = new URL(resetLinks.get(email)!).pathname.split("/").pop()!;
    await edgeRequest("/request-password-reset", {
      email,
      redirectTo: `${origin}/reset-password?next=/settings`,
    });
    const second = new URL(resetLinks.get(email)!).pathname.split("/").pop()!;
    expect(
      (await edgeRequest("/reset-password", { token: second, newPassword: "short" })).status,
    ).toBe(400);
    const newPassword = "an updated long test passphrase";
    expect((await edgeRequest("/reset-password", { token: second, newPassword })).status).toBe(200);
    expect(await (await edgeRequest("/get-session", undefined, previousCookie)).json()).toBeNull();
    expect(await db.select().from(session).where(eq(session.userId, id))).toHaveLength(0);
    expect((await edgeRequest("/reset-password", { token: second, newPassword })).status).toBe(400);
    expect((await edgeRequest("/reset-password", { token: first, newPassword })).status).toBe(400);
    expect((await edgeRequest("/sign-in/email", { email, password })).status).toBe(401);
    expect((await edgeRequest("/sign-in/email", { email, password: newPassword })).status).toBe(
      200,
    );
  });

  it("rejects expired reset links without changing the password", async () => {
    const email = "reset-expired@example.com";
    await register(email);
    await edgeRequest("/request-password-reset", { email, redirectTo: `${origin}/reset-password` });
    const token = new URL(resetLinks.get(email)!).pathname.split("/").pop()!;
    await db
      .update(verification)
      .set({ expiresAt: new Date(0) })
      .where(eq(verification.identifier, `reset-password:${token}`));
    expect(
      (await edgeRequest("/reset-password", { token, newPassword: "a new long passphrase" }))
        .status,
    ).toBe(400);
    expect(
      (await edgeRequest("/email-otp/verify-email", { email, otp: codes.get(email) })).status,
    ).toBe(200);
    expect((await edgeRequest("/sign-in/email", { email, password })).status).toBe(200);
  });
});
