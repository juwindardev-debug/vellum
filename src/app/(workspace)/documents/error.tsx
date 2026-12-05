"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function DocumentsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="The document vault could not be loaded"
      description="Something went wrong while preparing the document records. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
