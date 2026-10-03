"use client";

import { createContext, useContext } from "react";

import type { Account } from "@/modules/account/types";

const AccountContext = createContext<Account | null>(null);

export function AccountProvider({
  account,
  children,
}: {
  account: Account;
  children: React.ReactNode;
}) {
  return <AccountContext value={account}>{children}</AccountContext>;
}

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("AccountProvider is required");
  return account;
}
