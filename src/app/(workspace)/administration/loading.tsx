import { PageSkeleton } from "@/components/ui/states";

export default function AdministrationLoading() {
  return (
    <div aria-busy="true">
      <PageSkeleton rows={5} />
    </div>
  );
}
