import { PageSkeleton } from "@/components/ui/states";

export default function EntitiesLoading() {
  return (
    <div aria-busy="true">
      <PageSkeleton rows={6} />
    </div>
  );
}
