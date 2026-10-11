"use client";

import { ArrowRightIcon, LoaderCircleIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { useClientReady } from "@/modules/auth/state/use-client-ready";

export function AuthSubmit({
  pending,
  label,
  pendingLabel,
  disabled = false,
}: {
  pending: boolean;
  label: string;
  pendingLabel: string;
  disabled?: boolean;
}) {
  const ready = useClientReady();
  return (
    <Button
      type="submit"
      variant="primary"
      size="lg"
      disabled={!ready || pending || disabled}
      className="group text-body-sm enabled:hover:shadow-auth-action-hover relative h-12 w-full overflow-hidden duration-(--duration-base) motion-reduce:transition-none"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-r from-transparent via-white/20 to-transparent opacity-0 transition-opacity duration-(--duration-base) group-enabled:group-hover:opacity-100 motion-reduce:transition-none"
      />
      {pending ? (
        <LoaderCircleIcon aria-hidden="true" className="size-4 motion-safe:animate-spin" />
      ) : null}
      <span className="relative">{pending ? pendingLabel : label}</span>
      {!pending ? (
        <ArrowRightIcon
          aria-hidden="true"
          className="size-4 transition-transform duration-(--duration-base) motion-safe:group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      ) : null}
    </Button>
  );
}
