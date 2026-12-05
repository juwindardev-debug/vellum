"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { HardDriveUpload, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * UploadDialog — an honest explanation of the deferred storage capability.
 * It never reports a fake success and makes clear that secure upload/storage is
 * delivered in Workstream 4 (Neon Object Storage + server-side authorization).
 */
export function UploadDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-[#101a15]/40 backdrop-blur-[1px] data-[state=open]:animate-[vellum-overlay-in_160ms_var(--ease-standard)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-[var(--z-drawer)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-surface p-5 shadow-lg outline-none"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brass-soft text-brass-ink">
              <HardDriveUpload aria-hidden strokeWidth={1.6} className="size-5" />
            </span>
            <div className="min-w-0">
              <Dialog.Title className="font-display text-[1.2rem] leading-tight text-ink">
                Secure upload is not available yet
              </Dialog.Title>
              <p className="mt-1.5 text-caption leading-relaxed text-muted text-pretty">
                VELLUM does not accept file uploads in this demonstration. Secure
                upload, virus scanning, private storage and signed-URL access become
                available in <strong className="font-semibold text-ink-2">Workstream 4</strong>{" "}
                (Neon Object Storage + server-side authorization).
              </p>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-surface-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <X aria-hidden strokeWidth={1.7} className="size-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-md border border-line bg-surface-soft/60 px-3 py-2 text-[11px] text-faint">
            <ShieldCheck aria-hidden strokeWidth={1.7} className="size-4 shrink-0 text-[color:var(--color-sage-ink)]" />
            Storage integration planned for Workstream 4. No file was uploaded.
          </div>

          <div className="mt-4 flex justify-end">
            <Dialog.Close asChild>
              <Button variant="secondary" size="sm">
                Understood
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
