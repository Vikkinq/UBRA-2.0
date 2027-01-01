import { FileText } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminAuditLogsPage() {
  return (
    <div>
      <AdminPageHeader title="Audit Logs" description="Review administrative actions and system events." />
      <EmptyState
        icon={FileText}
        title="No audit entries yet"
        description="Sensitive changes and staff actions will be recorded here for compliance."
      />
    </div>
  );
}