"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function AdministrationError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Administration could not be loaded"
      description="Something went wrong while preparing workspace administration. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
