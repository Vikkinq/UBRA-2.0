import { redirect } from "next/navigation";

import { AdminNavbar } from "@/components/admin/AdminNavbar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { getServerUser } from "@/lib/auth";
import { isAdmin } from "@/lib/is-admin";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();

  if (!user) redirect("/login");
  if (!isAdmin(user)) redirect("/dashboard");

  return (
    <SidebarProvider>
      <AdminSidebar user={user} />
      <div className="flex min-h-svh flex-1 flex-col">
        <AdminNavbar />
        <main className="flex-1 p-6">
          {children}
          <Toaster richColors closeButton position="top-right" />
        </main>
      </div>
    </SidebarProvider>
  );
}