"use client";
import * as React from "react";
import type { ExportFormat } from "@/modules/articles/types";

// A download that hasn't finished by then has failed in practice; the spinner must not run forever.
const TIMEOUT_MS = 60_000;

async function failure(response: Response) {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    if (body.error?.message) return body.error.message;
  } catch {}
  return "The download failed. Try again.";
}

const filenameOf = (header: string | null) => /filename="([^"]+)"/.exec(header ?? "")?.[1];

/**
 * Fetches a download instead of following a link, so the button can show progress until the file
 * is ready and report a failure. One download at a time.
 */
export function useDownload(href: string | undefined, onError: (message: string) => void) {
  const [pending, setPending] = React.useState(false);
  const busy = React.useRef(false);
  const errorRef = React.useRef(onError);
  React.useEffect(() => {
    errorRef.current = onError;
  }, [onError]);

  const download = React.useCallback(
    async (format: ExportFormat) => {
      if (!href || busy.current) return;
      busy.current = true;
      setPending(true);
      try {
        const response = await fetch(`${href}?format=${format}`, {
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(await failure(response));
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = url;
        link.download =
          filenameOf(response.headers.get("content-disposition")) ?? `article.${format}`;
        document.body.append(link);
        link.click();
        link.remove();
        // The browser has taken the file by the next task; release the memory shortly after.
        setTimeout(() => URL.revokeObjectURL(url), 1_000);
      } catch (error) {
        errorRef.current(
          error instanceof DOMException && error.name === "TimeoutError"
            ? "The download took too long. Try again."
            : error instanceof TypeError
              ? "The download failed. Check your connection and try again."
              : error instanceof Error
                ? error.message
                : "The download failed. Try again.",
        );
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [href],
  );

  return { pending, download };
}
