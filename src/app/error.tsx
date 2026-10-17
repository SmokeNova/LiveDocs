"use client";

import Link from "next/link";
import { ServerCrashIcon } from "lucide-react";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { StatusScreen } from "@/common-components/feedback/status-screen";
import { Button } from "@/common-components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16">
      <BrandMark withWordmark />
      <StatusScreen
        icon={ServerCrashIcon}
        tone="danger"
        title="The workspace couldn’t load"
        description="Please try again in a moment. If this keeps happening, the project owner may need to check the database connection."
        announce="alert"
        className="flex-none"
        actions={
          <>
            <Button variant="primary" onClick={reset}>
              Try again
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/login" />}>
              Back to login
            </Button>
          </>
        }
      />
    </main>
  );
}
