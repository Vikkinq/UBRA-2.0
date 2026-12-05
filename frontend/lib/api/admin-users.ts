import { api } from "@/lib/api";
import type {
  AdminRoleOption,
  AdminUser,
  AdminUserFormValues,
  AdminUsersListResponse,
} from "@/lib/types/admin-users";

export type AdminUsersListParams = {
  page?: number;
  perPage?: number;
  search?: string;
  role?: string;
  status?: string;
  trashed?: "only" | "";
};

export async function fetchAdminUsers(params: AdminUsersListParams = {}): Promise<AdminUsersListResponse> {
  const { data } = await api.get<AdminUsersListResponse>("/admin/users", { params });
  return data;
}

export async function fetchAdminUser(id: number): Promise<AdminUser> {
  const { data } = await api.get<{ data: AdminUser }>(`/admin/users/${id}`);
  return data.data;
}

export async function fetchAdminRoleOptions(): Promise<AdminRoleOption[]> {
  const { data } = await api.get<{ data: AdminRoleOption[] }>("/admin/roles/options");
  return data.data;
}

export async function createAdminUser(
  payload: Pick<AdminUserFormValues, "name" | "email" | "username" | "contact" | "role" | "password" | "password_confirmation" | "status">,
): Promise<AdminUser> {
  const { data } = await api.post<{ data: AdminUser }>("/admin/users", payload);
  return data.data;
}

export async function updateAdminUser(
  id: number,
  payload: Partial<AdminUserFormValues>,
): Promise<AdminUser> {
  const { data } = await api.put<{ data: AdminUser }>(`/admin/users/${id}`, payload);
  return data.data;
}

export async function patchAdminUserStatus(id: number, status: "active" | "suspended"): Promise<AdminUser> {
  const { data } = await api.patch<{ data: AdminUser }>(`/admin/users/${id}/status`, { status });
  return data.data;
}

export async function deleteAdminUser(id: number): Promise<void> {
  await api.delete(`/admin/users/${id}`);
}

export async function restoreAdminUser(id: number): Promise<AdminUser> {
  const { data } = await api.patch<{ data: AdminUser }>(`/admin/users/${id}/restore`);
  return data.data;
}

export async function forceDeleteAdminUser(id: number): Promise<void> {
  await api.delete(`/admin/users/${id}/force`);
}