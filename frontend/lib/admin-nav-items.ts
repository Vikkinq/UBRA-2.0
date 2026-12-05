import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CreditCard,
  Database,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Puzzle,
  Receipt,
  Repeat,
  Settings,
  Shield,
  Users,
  Wallet,
} from "lucide-react";

export interface AdminNavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  permission: string;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const adminNavGroups: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", url: "/admin/dashboard", icon: LayoutDashboard, permission: "view.dashboard" }],
  },
  {
    label: "Setup",
    items: [
      { title: "User Management", url: "/admin/users", icon: Users, permission: "view.users" },
      { title: "Roles & Permissions", url: "/admin/roles", icon: Shield, permission: "view.roles" },
      { title: "Features", url: "/admin/features", icon: Puzzle, permission: "view.features" },
      { title: "General Masterdata", url: "/admin/masterdata", icon: Database, permission: "view.masterdata" },
    ],
  },
  {
    label: "Billing",
    items: [
      { title: "Plans", url: "/admin/plans", icon: CreditCard, permission: "view.plans" },
      { title: "Subscriptions", url: "/admin/subscriptions", icon: Repeat, permission: "view.subscriptions" },
      { title: "Billings", url: "/admin/billings", icon: Receipt, permission: "view.billings" },
      { title: "Payments", url: "/admin/payments", icon: Wallet, permission: "view.payments" },
    ],
  },
  {
    label: "General",
    items: [
      { title: "Support", url: "/admin/support", icon: LifeBuoy, permission: "view.support" },
      { title: "Announcements", url: "/admin/announcements", icon: Megaphone, permission: "view.announcements" },
      { title: "Reports", url: "/admin/reports", icon: BarChart3, permission: "view.reports" },
      { title: "Audit Logs", url: "/admin/audit-logs", icon: FileText, permission: "view.logs" },
      { title: "System Settings", url: "/admin/settings", icon: Settings, permission: "view.settings" },
    ],
  },
];

const segmentLabelEntries: [string, string][] = adminNavGroups.flatMap((group) =>
  group.items.map((item) => [item.url.replace(/^\/admin\//, ""), item.title] as [string, string]),
);

export const adminNavLabelBySegment: Record<string, string> = Object.fromEntries(segmentLabelEntries);