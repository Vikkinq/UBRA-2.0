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

export async function fetchAdminUser(ulid: string): Promise<AdminUser> {
  const { data } = await api.get<{ data: AdminUser }>(`/admin/users/${ulid}`);
  return data.data;
}

export async function fetchAdminRoleOptions(): Promise<AdminRoleOption[]> {
  const { data } = await api.get<{ data: AdminRoleOption[] }>("/admin/roles/options");
  return data.data;
}

function subscriptionPayload(values: Pick<AdminUserFormValues, "plan_id" | "billing_cycle" | "period_starts">) {
  return {
    plan_id: Number(values.plan_id),
    billing_cycle: values.billing_cycle,
    period_starts: values.period_starts,
  };
}

export async function createAdminUser(payload: AdminUserFormValues): Promise<AdminUser> {
  const { data } = await api.post<{ data: AdminUser }>("/admin/users", {
    name: payload.name,
    email: payload.email,
    username: payload.username || undefined,
    contact: payload.contact || undefined,
    role: payload.role,
    password: payload.password,
    password_confirmation: payload.password_confirmation,
    status: payload.status,
    ...subscriptionPayload(payload),
  });
  return data.data;
}

export async function updateAdminUser(ulid: string, payload: Partial<AdminUserFormValues>): Promise<AdminUser> {
  const body: Record<string, unknown> = { ...payload };

  if (payload.plan_id !== undefined && payload.billing_cycle && payload.period_starts) {
    body.plan_id = Number(payload.plan_id);
    body.billing_cycle = payload.billing_cycle;
    body.period_starts = payload.period_starts;
  }

  const { data } = await api.put<{ data: AdminUser }>(`/admin/users/${ulid}`, body);
  return data.data;
}

export async function patchAdminUserStatus(ulid: string, status: "active" | "suspended"): Promise<AdminUser> {
  const { data } = await api.patch<{ data: AdminUser }>(`/admin/users/${ulid}/status`, { status });
  return data.data;
}

export async function deleteAdminUser(ulid: string): Promise<void> {
  await api.delete(`/admin/users/${ulid}`);
}

export async function restoreAdminUser(ulid: string): Promise<AdminUser> {
  const { data } = await api.patch<{ data: AdminUser }>(`/admin/users/${ulid}/restore`);
  return data.data;
}

export async function forceDeleteAdminUser(ulid: string): Promise<void> {
  await api.delete(`/admin/users/${ulid}/force`);
}