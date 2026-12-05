import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Button — the canonical action primitive.
 * Variants map to the VELLUM token layer; no ad-hoc colors in feature code.
 */
export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "font-medium select-none",
    "rounded-md border transition-[background-color,border-color,color,box-shadow]",
    "duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--focus-ring-offset)]",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-forest text-[color:var(--color-surface)] border-forest hover:bg-forest-hover hover:border-forest-hover active:bg-forest",
        secondary:
          "bg-surface text-body border-line-strong hover:bg-surface-soft hover:text-ink active:bg-surface-sunken",
        subtle:
          "bg-forest-tint text-forest border-transparent hover:bg-[#dde6df]",
        ghost:
          "bg-transparent text-body border-transparent hover:bg-surface-soft hover:text-ink",
        danger:
          "bg-danger text-white border-danger hover:bg-[#96503f] hover:border-[#96503f]",
      },
      size: {
        sm: "h-8 px-3 text-label [&_svg]:size-3.5",
        md: "h-9 px-3.5 text-label [&_svg]:size-4",
        lg: "h-10 px-4 text-ui [&_svg]:size-4",
        icon: "h-9 w-9 p-0 [&_svg]:size-4",
        "icon-sm": "h-8 w-8 p-0 [&_svg]:size-4",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ className, variant, size, type = "button", ...props }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
