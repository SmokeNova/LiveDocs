import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const inputVariants = cva(
  [
    "text-mist placeholder:text-ash w-full min-w-0 border bg-white/2",
    "border-white/8 transition-[border-color,box-shadow] duration-(--duration-fast)",
    "outline-none hover:border-smoke",
    "focus-visible:border-violet focus-visible:shadow-[0_0_0_3px_--alpha(var(--color-violet)/16%)]",
    "aria-invalid:border-danger aria-invalid:focus-visible:border-danger",
    "aria-invalid:focus-visible:shadow-[0_0_0_3px_--alpha(var(--color-danger)/16%)]",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ],
  {
    variants: {
      size: {
        /** 32px — inline filters, toolbars, dialogs with dense rows. */
        sm: "text-caption h-8 rounded-md px-2.5",
        /** 40px — forms. */
        default: "text-ui h-10 rounded-md px-3",
      },
    },
    defaultVariants: { size: "default" },
  },
);

function Input({
  className,
  size,
  ...props
}: Omit<InputPrimitive.Props, "size"> & VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(inputVariants({ size, className }))}
      {...props}
    />
  );
}

export { Input, inputVariants };
