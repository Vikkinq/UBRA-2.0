export type SkeletonVariant =
  | "table"
  | "cards"
  | "form"
  | "detail"
  | "dashboard"
  | "settings"
  | "masterdata"
  | "default";

const TABLE_LIST_PATHS = new Set([
  "/admin/users",
  "/admin/roles",
  "/admin/features",
  "/admin/subscriptions",
  "/admin/audit-logs",
  "/admin/announcements",
  "/admin/billings",
  "/admin/payments",
  "/admin/support",
  "/admin/reports",
]);

/** Map an admin pathname to the skeleton layout used during navigation loading. */
export function resolveAdminSkeletonVariant(pathname: string): SkeletonVariant {
  const path = pathname.split("?")[0]?.replace(/\/$/, "") ?? "";

  if (path === "/admin/dashboard") {
    return "dashboard";
  }
  if (path === "/admin/settings") {
    return "settings";
  }
  if (path.startsWith("/admin/masterdata")) {
    return "masterdata";
  }
  if (path === "/admin/plans") {
    return "cards";
  }
  if (path.endsWith("/create") || path.endsWith("/edit")) {
    return "form";
  }
  if (/^\/admin\/subscriptions\/[^/]+$/.test(path)) {
    return "detail";
  }
  if (TABLE_LIST_PATHS.has(path)) {
    return "table";
  }

  return "default";
}