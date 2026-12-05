"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function ReportsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Reports could not be loaded"
      description="Something went wrong while preparing the report catalogue. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
