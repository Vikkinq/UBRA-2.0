export function formatAdminRole(role: string | null | undefined): string {
  if (!role) return "—";
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatAccountStatus(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}