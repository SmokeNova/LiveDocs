import Link from "next/link";
import { FileQuestionIcon } from "lucide-react";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { Button } from "@/common-components/ui/button";
import { EmptyState } from "@/common-components/feedback/empty-state";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-24">
      <BrandMark withWordmark />
      <EmptyState
        icon={FileQuestionIcon}
        title="This article isn't here"
        description="It may have been deleted, or your access to it was revoked."
        action={
          <Button
            variant="primary"
            size="lg"
            nativeButton={false}
            render={<Link href="/articles" />}
          >
            Back to Articles
          </Button>
        }
      />
    </main>
  );
}
