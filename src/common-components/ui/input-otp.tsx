"use client";

import * as React from "react";
import { OTPInput, OTPInputContext } from "input-otp";
import { cn } from "@/lib/utils";

/** shadcn's input-otp composition, adapted to the LiveDocs tokens and target sizes. */
function InputOTP({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<typeof OTPInput>) {
  return (
    <OTPInput
      data-slot="input-otp"
      spellCheck={false}
      containerClassName={cn("flex items-center gap-2 has-disabled:opacity-50", containerClassName)}
      className={cn("disabled:cursor-not-allowed", className)}
      {...props}
    />
  );
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-group"
      className={cn("flex items-center gap-1.5 sm:gap-2", className)}
      {...props}
    />
  );
}

function InputOTPSlot({
  index,
  className,
  ...props
}: React.ComponentProps<"div"> & { index: number }) {
  const context = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = context?.slots[index] ?? {};
  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      aria-hidden="true"
      className={cn(
        "text-heading bg-carbon border-graphite-strong text-paper data-[active=true]:border-signal data-[active=true]:ring-signal/30 relative flex h-12 w-9 items-center justify-center rounded-lg border font-medium tabular-nums transition-[border-color,box-shadow] data-[active=true]:ring-2 motion-reduce:transition-none sm:w-12",
        className,
      )}
      {...props}
    >
      {char}
      {hasFakeCaret ? <span className="bg-signal pointer-events-none absolute h-5 w-px" /> : null}
    </div>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSlot };
