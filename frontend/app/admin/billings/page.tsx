import { Receipt } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminBillingsPage() {
  return (
    <div>
      <AdminPageHeader title="Billings" description="Review invoices and billing history." />
      <EmptyState
        icon={Receipt}
        title="No billings yet"
        description="Generated invoices and billing cycles will be listed on this page."
      />
    </div>
  );
}