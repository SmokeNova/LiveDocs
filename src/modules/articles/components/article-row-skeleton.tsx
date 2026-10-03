import { FileTextIcon, MoreHorizontalIcon } from "lucide-react";
import { Skeleton } from "@/common-components/ui/skeleton";
import { Button } from "@/common-components/ui/button";

export function ArticleRowSkeleton() {
  return (
    <tr aria-hidden="true" className="border-graphite-soft border-b last:border-b-0">
      <td className="min-w-0 py-4 pr-0 pl-5 align-middle sm:pr-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="text-fog hidden size-10 shrink-0 place-items-center rounded-lg bg-white/4 sm:grid">
            <FileTextIcon className="size-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0 flex-1">
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="mt-1 h-4 w-4/5" />
            <Skeleton className="mt-1 h-4 w-2/5 sm:hidden" />
          </div>
        </div>
      </td>
      <td className="hidden px-5 py-4 align-middle md:table-cell">
        <Skeleton className="h-4 w-12" />
      </td>
      <td className="hidden px-5 py-4 align-middle sm:table-cell">
        <span className="inline-flex rounded-full bg-white/5 px-2 py-1">
          <Skeleton className="h-3 w-10" />
        </span>
      </td>
      <td className="px-3 py-4 align-middle lg:px-5">
        <Skeleton className="h-4 w-full max-w-20" />
      </td>
      <td className="px-3 py-4 text-right align-middle">
        <Button
          variant="subtle"
          size="icon"
          className="size-10"
          disabled
          tabIndex={-1}
          aria-label="Article actions loading"
        >
          <MoreHorizontalIcon />
        </Button>
      </td>
    </tr>
  );
}
