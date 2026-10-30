"use client";

import Link from "next/link";

import { BrandedStatusPage } from "@/common-components/feedback/branded-status-page";
import { Button } from "@/common-components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <BrandedStatusPage
      title="LiveDocs couldn’t load"
      description="Please try again in a moment. Your articles are safe."
      announce="alert"
      actions={
        <>
          <Button variant="primary" onClick={reset}>
            Try again
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
            Go to LiveDocs
          </Button>
        </>
      }
    />
  );
}
