"use client";

import { ErrorState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

export default function PortfolioError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="The asset register could not be loaded"
      description="Something went wrong while loading the register. Please try again."
      action={<Button onClick={() => reset()}>Retry</Button>}
    />
  );
}
