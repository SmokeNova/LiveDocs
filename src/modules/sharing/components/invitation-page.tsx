"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/common-components/ui/button";
import { BrandMark } from "@/common-components/brand/brand-mark";
import { articleRequest } from "@/modules/articles/data/articles-client";
import type { InvitationStatus } from "@/modules/sharing/types";
import { authClient } from "@/lib/auth-client";

export function InvitationPage({ shareId, signedIn }: { shareId: string; signedIn: boolean }) {
  const router = useRouter();
  const [result, setResult] = useState<InvitationStatus | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    async function claim() {
      try {
        await articleRequest("/api/invitations/claim", { method: "POST" });
        const status = await articleRequest<InvitationStatus>(`/api/invitations/${shareId}`);
        if (active) setResult(status);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not open the invitation.");
      }
    }
    void claim();
    return () => {
      active = false;
    };
  }, [shareId, signedIn]);
  const next = encodeURIComponent(`/invitations/${shareId}`);
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col justify-center px-6 py-16">
      <BrandMark withWordmark />
      <h1 className="text-heading-xl text-paper mt-8">An article invitation</h1>
      <p className="text-body text-fog mt-4">
        {!signedIn
          ? "Sign in or create an account using the address that received this invitation. New accounts verify their email before receiving access."
          : result?.state === "wrong_account"
            ? "This invitation belongs to another email address. Switch to the account that received it."
            : result?.state === "unavailable"
              ? "This invitation has expired, was removed, or is no longer available. Ask the owner to send a new invitation."
              : result?.state === "available"
                ? "Your article is ready to open."
                : "Checking your invitation…"}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {!signedIn ? (
          <>
            <Button
              variant="primary"
              nativeButton={false}
              render={<Link href={`/login?next=${next}`} />}
            >
              Sign in
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`/signup?next=${next}`} />}
            >
              Create account
            </Button>
          </>
        ) : result?.state === "available" ? (
          <Button variant="primary" onClick={() => router.push(`/articles/${result.articleId}`)}>
            Open article
          </Button>
        ) : result?.state === "wrong_account" ? (
          <Button
            variant="outline"
            onClick={async () => {
              await authClient.signOut();
              router.replace(`/login?next=${next}`);
              router.refresh();
            }}
          >
            Switch account
          </Button>
        ) : (
          <Button variant="outline" nativeButton={false} render={<Link href="/articles" />}>
            Back to articles
          </Button>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-ui text-danger mt-4">
          {error}
        </p>
      ) : null}
    </main>
  );
}
