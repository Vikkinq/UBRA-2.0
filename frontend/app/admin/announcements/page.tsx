import { Megaphone } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";

export default function AdminAnnouncementsPage() {
  return (
    <div>
      <AdminPageHeader title="Announcements" description="Publish updates and notices to users." />
      <EmptyState
        icon={Megaphone}
        title="No announcements yet"
        description="Create banners or in-app messages when you are ready to communicate with users."
      />
    </div>
  );
}