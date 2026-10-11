"use client";

import { useEffect, useRef } from "react";
import { CircleAlertIcon } from "lucide-react";

export function AuthAlert({ message }: { message: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message) ref.current?.focus();
  }, [message]);
  if (!message) return null;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      className="border-danger/30 bg-danger/8 text-bone flex items-start gap-3 rounded-lg border p-3.5"
    >
      <CircleAlertIcon aria-hidden="true" className="text-danger mt-0.5 size-4 shrink-0" />
      <p className="text-caption">{message}</p>
    </div>
  );
}
