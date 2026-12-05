import { Skeleton } from "@/components/ui/skeleton";

export function SettingsPanelSkeleton() {
  return (
    <div className="grid max-w-3xl gap-6">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}