"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function AuditError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="The audit explorer could not be loaded"
      description="Something went wrong while preparing audit events. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
