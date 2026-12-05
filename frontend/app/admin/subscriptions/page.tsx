import { Repeat } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminSubscriptionsPage() {
  return (
    <div>
      <AdminPageHeader title="Subscriptions" description="Track active and past customer subscriptions." />
      <EmptyState
        icon={Repeat}
        title="No subscriptions yet"
        description="When users subscribe to a plan, their subscription records will appear here."
      />
    </div>
  );
}