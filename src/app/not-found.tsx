import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-6">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid size-11 place-items-center rounded-md border border-[rgba(200,177,137,0.5)] font-display text-lg text-brass">
          V
        </span>
        <p className="mt-6 eyebrow">Error 404</p>
        <h1 className="mt-2 font-display text-[2rem] leading-tight text-ink">
          This page could not be found.
        </h1>
        <p className="mt-3 text-ui text-muted text-pretty">
          The route you requested is not part of the VELLUM workspace, or it has
          not been built yet.
        </p>
        <Link
          href="/overview"
          className={cn(buttonVariants({ variant: "primary" }), "mt-6 inline-flex")}
        >
          <ArrowLeft aria-hidden="true" />
          Back to Overview
        </Link>
      </div>
    </div>
  );
}
