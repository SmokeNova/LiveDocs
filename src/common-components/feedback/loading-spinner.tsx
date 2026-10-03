import { LoaderCircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function LoadingSpinner({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex min-h-0 flex-1 flex-col items-center justify-center gap-4 py-16",
        className,
      )}
    >
      <LoaderCircleIcon
        aria-hidden="true"
        className="text-signal size-8 animate-spin motion-reduce:animate-none"
        strokeWidth={1.7}
      />
      <span className="text-ui text-fog">{label}</span>
    </div>
  );
}
