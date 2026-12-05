"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { SidebarContent, type ShellIdentity } from "./sidebar-content";

/**
 * MobileNav — an accessible slide-over drawer for viewports below `lg`.
 *
 * Uses Radix Dialog for correct semantics: focus trapping, Escape to close,
 * scroll lock, and focus restoration to the trigger. The drawer is fully
 * keyboard and screen-reader operable. Hidden on desktop via `lg:hidden`.
 */
export function MobileNav({ identity }: { identity: ShellIdentity }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            aria-label="Open navigation menu"
            className="grid size-9 place-items-center rounded-md border border-line-strong bg-surface text-body transition-colors hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2"
          >
            <Menu aria-hidden="true" strokeWidth={1.7} className="size-[18px]" />
          </button>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay
            className="fixed inset-0 z-[var(--z-overlay)] bg-[#101a15]/45 backdrop-blur-[1px]"
            style={{ animation: "vellum-overlay-in 180ms var(--ease-standard)" }}
          />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-[var(--z-drawer)] flex w-[17.5rem] max-w-[86vw] flex-col bg-[var(--color-sidebar)] shadow-lg outline-none"
            style={{ animation: "vellum-drawer-in 220ms var(--ease-emphasized)" }}
          >
            <Dialog.Title className="sr-only">VELLUM navigation</Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close navigation menu"
                className="absolute right-3 top-4 z-10 grid size-8 place-items-center rounded-md text-[var(--color-sidebar-fg)] transition-colors hover:bg-[var(--color-sidebar-hover)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-sidebar-accent)]"
              >
                <X aria-hidden="true" strokeWidth={1.7} className="size-4" />
              </button>
            </Dialog.Close>
            <div className="scroll-slim h-full overflow-y-auto">
              <SidebarContent identity={identity} onNavigate={() => setOpen(false)} />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
