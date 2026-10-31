"use client";

import { createContext, useContext, useEffect } from "react";
import { useRouter } from "next/navigation";

import type { Account } from "@/modules/account/types";

const AccountContext = createContext<Account | null>(null);
const CHANNEL = "livedocs-account";

/** Tells this account's other open tabs that its profile or preferences changed. */
export function announceAccountChange() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("changed");
  channel.close();
}

export function AccountProvider({
  account,
  children,
}: {
  account: Account;
  children: React.ReactNode;
}) {
  const router = useRouter();
  // Another tab saved settings: re-read the account, so an open editor's spellcheck follows.
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => router.refresh();
    return () => channel.close();
  }, [router]);
  return <AccountContext value={account}>{children}</AccountContext>;
}

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("AccountProvider is required");
  return account;
}
