"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function ApprovalsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="The approval queue could not be loaded"
      description="Something went wrong while preparing the review queue. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
