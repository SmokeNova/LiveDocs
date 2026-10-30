import Link from "next/link";

import { BrandedStatusPage } from "@/common-components/feedback/branded-status-page";
import { Button } from "@/common-components/ui/button";

/**
 * A public `/view` link that no longer opens. The same page whether the visitor arrives at a dead
 * link or was reading when the owner stopped sharing, so a reload doesn't change what they see.
 */
export function PublicLinkUnavailable() {
  return (
    <BrandedStatusPage
      title="This link isn’t available"
      description="The owner stopped sharing this article, or it was removed."
      announce="status"
      actions={
        <Button variant="primary" nativeButton={false} render={<Link href="/" />}>
          Go to LiveDocs
        </Button>
      }
    />
  );
}
