"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Sheet — accessible right-side slide-over panel built on Radix Dialog.
 * Provides focus trapping, Escape-to-close, focus restoration and scroll lock.
 * Compose with SheetHeader / SheetBody / SheetFooter.
 */
export function Sheet({
  open,
  onOpenChange,
  children,
  widthClassName = "max-w-[480px]",
  closeLabel = "Close panel",
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  widthClassName?: string;
  closeLabel?: string;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-[#101a15]/40 backdrop-blur-[1px] data-[state=open]:animate-[vellum-overlay-in_180ms_var(--ease-standard)]" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={onCloseAutoFocus}
          className={cn(
            "fixed inset-y-0 right-0 z-[var(--z-drawer)] flex w-full flex-col bg-surface shadow-lg outline-none",
            "data-[state=open]:animate-[vellum-drawer-in-right_240ms_var(--ease-emphasized)]",
            widthClassName,
          )}
        >
          {children}
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label={closeLabel}
              className="absolute right-4 top-4 grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-surface-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <X aria-hidden strokeWidth={1.7} className="size-4" />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function SheetHeader({
  eyebrow,
  title,
  meta,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("border-b border-line px-5 py-4 pr-14", className)}>
      {eyebrow ? <p className="eyebrow mb-1.5">{eyebrow}</p> : null}
      <Dialog.Title asChild>
        <h2 className="font-display text-[1.35rem] leading-tight text-ink">{title}</h2>
      </Dialog.Title>
      {meta ? <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div> : null}
    </div>
  );
}

export function SheetBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("scroll-slim flex-1 overflow-y-auto px-5 py-4", className)}>
      {children}
    </div>
  );
}

export function SheetFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2 border-t border-line px-5 py-3", className)}>
      {children}
    </div>
  );
}
