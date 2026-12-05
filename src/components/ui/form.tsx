import * as React from "react";
import { cn } from "@/lib/utils";

const controlBase =
  "block w-full rounded-md border border-line-strong bg-surface text-body " +
  "placeholder:text-faint transition-[border-color,box-shadow] " +
  "duration-[var(--duration-fast)] ease-[var(--ease-standard)] " +
  "focus-visible:outline-none focus-visible:border-[var(--focus-ring)] " +
  "focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/25 " +
  "disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-surface-soft";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, type = "text", ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(controlBase, "h-9 px-3 text-ui", className)}
      {...props}
    />
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(controlBase, "min-h-20 px-3 py-2 text-ui", className)}
      {...props}
    />
  );
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          controlBase,
          "h-9 appearance-none pl-3 pr-9 text-ui cursor-pointer",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-faint"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      >
        <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
});

export function Label({
  className,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-label font-medium text-ink-2", className)}
      {...props}
    >
      {children}
    </label>
  );
}

export function FieldHint({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-caption text-faint", className)} {...props} />;
}

/** Checkbox — token-styled native control for reliable a11y behavior. */
export const Checkbox = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Checkbox({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="checkbox"
      className={cn(
        "size-4 rounded-[5px] border border-line-strong bg-surface text-forest",
        "accent-forest focus-visible:outline-none focus-visible:ring-2",
        "focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1",
        "disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
});
