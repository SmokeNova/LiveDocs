"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { ArticleRequestError } from "@/modules/articles/data/articles-client";

import { useWorkspaceChrome } from "../state/workspace-chrome";

/** True when a request failed because the session ended; `SessionToasts` reports those. */
export const sessionEnded = (error: unknown) =>
  error instanceof ArticleRequestError && error.status === 401;

/**
 * Any change that fails because the session ended says so once, with a way back in. The sign-in
 * page returns to where the person was.
 */
function SessionToasts() {
  const client = useQueryClient();
  const router = useRouter();
  const { notify } = useWorkspaceChrome();

  React.useEffect(
    () =>
      client.getMutationCache().subscribe((event) => {
        if (event.type !== "updated" || event.action.type !== "error") return;
        const { error } = event.action;
        if (!sessionEnded(error)) return;
        notify({
          title: "Your session ended",
          description: "Sign in again to keep working. Nothing you saved is lost.",
          tone: "danger",
          key: "session",
          action: {
            label: "Sign in",
            onClick: () => {
              const next = `${window.location.pathname}${window.location.search}`;
              router.push(`/login?next=${encodeURIComponent(next)}`);
            },
          },
        });
      }),
    [client, notify, router],
  );

  return null;
}

export { SessionToasts };
