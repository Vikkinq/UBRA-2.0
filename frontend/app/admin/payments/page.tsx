import { Wallet } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminPaymentsPage() {
  return (
    <div>
      <AdminPageHeader title="Payments" description="Monitor payment transactions and reconciliation." />
      <EmptyState
        icon={Wallet}
        title="No payments yet"
        description="Successful charges and payment attempts will show up here."
      />
    </div>
  );
}