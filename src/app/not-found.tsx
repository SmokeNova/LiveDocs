import Link from "next/link";

import { BrandedStatusPage } from "@/common-components/feedback/branded-status-page";
import { Button } from "@/common-components/ui/button";

export default function NotFound() {
  return (
    <BrandedStatusPage
      title="This page isn’t here"
      description="The link may be mistyped, or what it pointed to was moved or deleted."
      actions={
        <Button variant="primary" nativeButton={false} render={<Link href="/" />}>
          Go to LiveDocs
        </Button>
      }
    />
  );
}
