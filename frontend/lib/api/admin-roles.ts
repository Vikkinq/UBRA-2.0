import { api } from "@/lib/api";
import type {
  AdminRole,
  AdminRoleFormValues,
  AdminRolesListResponse,
  PermissionCatalogResponse,
} from "@/lib/types/admin-roles";

export type AdminRolesListParams = {
  page?: number;
  perPage?: number;
  search?: string;
};

export async function fetchAdminRoles(params: AdminRolesListParams = {}): Promise<AdminRolesListResponse> {
  const { data } = await api.get<AdminRolesListResponse>("/admin/roles", { params });
  return data;
}

export async function fetchAdminRole(id: number): Promise<AdminRole> {
  const { data } = await api.get<{ data: AdminRole }>(`/admin/roles/${id}`);
  return data.data;
}

export async function fetchAdminPermissionCatalog(): Promise<PermissionCatalogResponse> {
  const { data } = await api.get<PermissionCatalogResponse>("/admin/permissions");
  return data;
}

export async function createAdminRole(payload: AdminRoleFormValues): Promise<AdminRole> {
  const { data } = await api.post<{ data: AdminRole }>("/admin/roles", payload);
  return data.data;
}

export async function updateAdminRole(id: number, payload: Partial<AdminRoleFormValues>): Promise<AdminRole> {
  const { data } = await api.put<{ data: AdminRole }>(`/admin/roles/${id}`, payload);
  return data.data;
}

export async function deleteAdminRole(id: number): Promise<void> {
  await api.delete(`/admin/roles/${id}`);
}