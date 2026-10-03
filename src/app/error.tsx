"use client";

import Link from "next/link";

import { Button } from "@/common-components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <h1 className="text-heading text-paper">The workspace couldn’t load.</h1>
      <p className="text-body-sm text-fog mt-3">
        Please try again in a moment. If this keeps happening, the project owner may need to check
        the database connection.
      </p>
      <div className="mt-6 flex gap-3">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
          Back to login
        </Button>
      </div>
    </main>
  );
}
