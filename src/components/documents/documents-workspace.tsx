"use client";

import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DocumentDirectory } from "./document-directory";
import { DocumentDetailPanel, type DocumentDetailData } from "./document-detail-panel";
import { UploadDialog } from "./upload-dialog";
import type { DocumentSummary } from "@/lib/data/documents";
import type { DocumentRecord } from "@/lib/data/types";

export type DocumentsWorkspaceProps = {
  documents: DocumentRecord[];
  entityNames: Record<string, string>;
  assetNames: Record<string, string>;
  asOf: string;
  summary: DocumentSummary;
  details: Record<string, DocumentDetailData>;
};

export function DocumentsWorkspace({
  documents,
  entityNames,
  assetNames,
  asOf,
  summary,
  details,
}: DocumentsWorkspaceProps) {
  const [detailId, setDetailId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const returnFocusIdRef = useRef<string | null>(null);

  function openDoc(id: string, el: HTMLElement | null) {
    returnFocusIdRef.current = el?.getAttribute("data-focus-return") ?? null;
    setDetailId(id);
    setOpen(true);
  }

  function handleOpenChange(o: boolean) {
    setOpen(o);
    if (!o) setDetailId(null);
  }

  // Restore focus to the opening trigger after the sheet closes (re-query by
  // stable attribute; retry past Radix's close-focus to <body>).
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) {
      const id = returnFocusIdRef.current;
      if (id) {
        const timers = [0, 120, 300, 500].map((ms) =>
          setTimeout(() => {
            const el = document.querySelector<HTMLElement>(
              `[data-focus-return="${id}"]`,
            );
            if (el && document.activeElement !== el) el.focus();
          }, ms),
        );
        return () => timers.forEach(clearTimeout);
      }
    }
    wasOpen.current = open;
  }, [open]);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-caption text-faint text-pretty">
          A governed archive of {summary.total} document records · access-controlled
          workspace (metadata only).
        </p>
        <Button variant="secondary" size="sm" onClick={() => setUploadOpen(true)}>
          <Upload aria-hidden strokeWidth={1.8} />
          Upload document
        </Button>
      </div>

      <DocumentDirectory
        documents={documents}
        entityNames={entityNames}
        assetNames={assetNames}
        asOf={asOf}
        summary={summary}
        onOpenDoc={openDoc}
      />

      <DocumentDetailPanel
        data={detailId ? details[detailId] ?? null : null}
        open={open}
        onOpenChange={handleOpenChange}
      />

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </div>
  );
}
