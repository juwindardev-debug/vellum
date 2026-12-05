"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function OverviewError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="The overview could not be loaded"
      description="Something went wrong while preparing the consolidated position. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
