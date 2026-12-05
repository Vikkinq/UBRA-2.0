import type { PaginationMeta } from "@/lib/types/job-applications";

export type PermissionCatalogGroups = Record<
  string,
  {
    label: string;
    permissions: Record<string, string>;
  }
>;

export type AdminRole = {
  id: number;
  name: string;
  permissions: string[];
  usersCount: number;
  isSystem: boolean;
  nameLocked: boolean;
  permissionsLocked: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminRoleFormValues = {
  name: string;
  permissions: string[];
};

export const emptyAdminRoleFormValues: AdminRoleFormValues = {
  name: "",
  permissions: [],
};

export type AdminRolesListResponse = {
  data: AdminRole[];
  meta: PaginationMeta;
};

export type PermissionCatalogResponse = {
  groups: PermissionCatalogGroups;
};