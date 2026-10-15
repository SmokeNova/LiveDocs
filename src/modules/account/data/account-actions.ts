"use server";

import { revalidatePath } from "next/cache";

import { accountRepository } from "@/modules/account/data/account-repository";
import { accountSchema } from "@/modules/account/schemas";
import { getVerifiedSession } from "@/server/auth/session";
import { getDb } from "@/server/db/client";

export async function saveAccount(input: unknown) {
  const session = await getVerifiedSession();
  if (!session)
    return { ok: false, message: "Your session expired. Sign in again to save changes." } as const;
  const result = accountSchema.safeParse(input);
  if (!result.success) return { ok: false, message: result.error.issues[0].message } as const;
  try {
    await accountRepository(getDb()).save(session.user.id, result.data);
    revalidatePath("/", "layout");
    return { ok: true } as const;
  } catch {
    console.error("Account update failed. Check database connectivity.");
    return { ok: false, message: "Changes could not be saved. Please try again." } as const;
  }
}
