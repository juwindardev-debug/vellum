import { PageSkeleton } from "@/components/ui/states";

export default function AuditLoading() {
  return (
    <div aria-busy="true">
      <PageSkeleton rows={6} />
    </div>
  );
}
