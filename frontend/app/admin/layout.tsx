import { redirect } from "next/navigation";

import { AdminBreadcrumbProvider } from "@/components/admin/AdminBreadcrumbContext";
import { AdminInteractiveScope } from "@/components/admin/AdminInteractiveScope";
import { AdminNavbar } from "@/components/admin/AdminNavbar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { getServerUser } from "@/lib/auth";
import { isAdmin } from "@/lib/is-admin";
import { UserProvider } from "@/lib/session";

import "./admin-interactive.css";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();

  if (!user) redirect("/login");
  if (!isAdmin(user)) redirect("/dashboard");

  return (
    <UserProvider user={user}>
      <SidebarProvider>
        <AdminBreadcrumbProvider>
          <AdminInteractiveScope />
          <AdminSidebar user={user} />
          <div className="flex min-h-svh flex-1 flex-col">
            <AdminNavbar />
            <main className="flex-1 p-6">
              {children}
              <Toaster richColors closeButton position="top-right" />
            </main>
          </div>
        </AdminBreadcrumbProvider>
      </SidebarProvider>
    </UserProvider>
  );
}