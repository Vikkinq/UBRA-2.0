"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Briefcase, ChevronLeft, LogOut } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ConfirmLogoutModal } from "@/components/modals/ConfirmLogoutModal";
import type { AuthUser } from "@/lib/auth";
import { adminNavGroups } from "@/lib/admin-nav-items";
import { logoutSession } from "@/lib/logout";
import { cn } from "@/lib/utils";

function getInitials(name?: string) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function canSeeNavItem(user: AuthUser, permission: string): boolean {
  if (user.roles.includes("super_admin")) {
    return true;
  }

  return user.permissions.includes(permission);
}

export function AdminSidebar({ user }: { user: AuthUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleLogoutConfirm() {
    setLogoutLoading(true);
    setLogoutError(null);

    try {
      await logoutSession();
      setLogoutOpen(false);
      router.push("/login");
      router.refresh();
    } catch (err) {
      setLogoutError(err instanceof Error ? err.message : "Could not log out. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  }

  function handleLogoutOpenChange(open: boolean) {
    if (logoutLoading) return;
    setLogoutOpen(open);
    if (!open) setLogoutError(null);
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="pointer-events-none">
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Briefcase className="size-4" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-none group-data-[collapsible=icon]:hidden">
                <span className="truncate text-base font-semibold tracking-tight text-foreground">UBRA</span>
                <span className="truncate text-xs font-medium text-primary">Admin</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {adminNavGroups.map((group) => {
          const visibleItems = group.items.filter((item) => canSeeNavItem(user, item.permission));

          if (visibleItems.length === 0) {
            return null;
          }

          return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const isActive = pathname === item.url || pathname?.startsWith(`${item.url}/`);

                    return (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton
                          render={<Link href={item.url} />}
                          isActive={isActive}
                          tooltip={item.title}
                        >
                          <item.icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <Separator className="mx-2 w-auto group-data-[collapsible=icon]:mx-1.5" />

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="pointer-events-none">
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium text-foreground">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
            <SidebarMenuButton
              type="button"
              className="text-muted-foreground"
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <ConfirmLogoutModal
        open={logoutOpen}
        onOpenChange={handleLogoutOpenChange}
        userName={user.name}
        onConfirm={handleLogoutConfirm}
        isLoading={logoutLoading}
        error={logoutError}
      />

      <SidebarEdgeToggle />
    </Sidebar>
  );
}

function SidebarEdgeToggle() {
  const { toggleSidebar, state } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="absolute top-1/2 -right-3 z-20 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm transition-colors hover:border-primary/30 hover:bg-accent hover:text-foreground"
    >
      <ChevronLeft className={cn("size-3.5 transition-transform", isCollapsed && "rotate-180")} />
    </button>
  );
}