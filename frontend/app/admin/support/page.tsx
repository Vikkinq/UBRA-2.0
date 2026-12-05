import { LifeBuoy } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminSupportPage() {
  return (
    <div>
      <AdminPageHeader title="Support" description="Handle customer tickets and replies." />
      <EmptyState
        icon={LifeBuoy}
        title="No support tickets yet"
        description="When users reach out for help, conversations will be managed from here."
      />
    </div>
  );
}