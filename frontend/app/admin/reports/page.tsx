import { BarChart3 } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminReportsPage() {
  return (
    <div>
      <AdminPageHeader title="Reports" description="Analytics and exports for platform operations." />
      <EmptyState
        icon={BarChart3}
        title="Reports coming soon"
        description="Charts and downloadable reports will be available on this page."
      />
    </div>
  );
}