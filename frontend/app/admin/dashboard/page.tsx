import { Briefcase, CalendarClock, Repeat, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function StatCard({ title, icon: Icon }: { title: string; icon: LucideIcon }) {
  return (
    <Card size="sm">
      <CardHeader className="border-b">
        <CardDescription className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" />
          {title}
        </CardDescription>
        <CardTitle className="text-2xl tabular-nums">—</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">Metrics will appear here.</p>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="Overview of platform activity and key metrics."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Users" icon={Users} />
        <StatCard title="Applications" icon={Briefcase} />
        <StatCard title="Interviews" icon={CalendarClock} />
        <StatCard title="Active Subscriptions" icon={Repeat} />
      </div>
    </div>
  );
}