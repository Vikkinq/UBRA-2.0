import { getServerUser } from "@/lib/auth";
import { DashboardView } from "@/components/app/dashboard/DashboardView";

export default async function DashboardPage() {
  const user = await getServerUser();

  return <DashboardView userName={user?.name ?? "there"} plan={user?.plan ?? null} />;
}
