"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function EntitiesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="The entity directory could not be loaded"
      description="Something went wrong while preparing the entity and ownership data. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
