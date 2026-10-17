import Link from "next/link";
import { FileQuestionIcon } from "lucide-react";

import { BrandMark } from "@/common-components/brand/brand-mark";
import { StatusScreen } from "@/common-components/feedback/status-screen";
import { Button } from "@/common-components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center px-6 py-16">
      <BrandMark withWordmark />
      <StatusScreen
        icon={FileQuestionIcon}
        title="This article isn’t here"
        description="It may have been deleted, or your access to it was revoked."
        className="flex-none"
        actions={
          <Button variant="primary" nativeButton={false} render={<Link href="/articles" />}>
            Back to articles
          </Button>
        }
      />
    </main>
  );
}
