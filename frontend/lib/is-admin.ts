export function isAdmin(user: { roles: string[] }): boolean {
  return user.roles.includes("super_admin") || user.roles.includes("admin");
}