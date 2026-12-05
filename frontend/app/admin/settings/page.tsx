import { Settings } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminSettingsPage() {
  return (
    <div>
      <AdminPageHeader title="System Settings" description="Global configuration for the UBRA platform." />
      <EmptyState
        icon={Settings}
        title="Settings will show up here"
        description="Environment options, integrations, and defaults will be configured from this page."
      />
    </div>
  );
}