export function hasPermission(
  user: { roles: string[]; permissions: string[] } | null | undefined,
  permission: string,
): boolean {
  if (!user) return false;
  if (user.roles.includes("super_admin")) return true;
  return user.permissions.includes(permission);
}