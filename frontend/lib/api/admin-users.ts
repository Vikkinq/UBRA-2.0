import { api } from "@/lib/api";
import type {
  AdminRoleOption,
  AdminUser,
  AdminUserFormValues,
  AdminUsersListResponse,
} from "@/lib/types/admin-users";
import { hasSubscriptionRole } from "@/lib/types/admin-users";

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
  const { data } = await api.get<{ data: AdminUser; upgrade_window: AdminUser['upgrade_window'] }>(`/admin/users/${ulid}`);
  return { ...data.data, upgrade_window: data.upgrade_window };
}

export async function fetchAdminRoleOptions(): Promise<AdminRoleOption[]> {
  const { data } = await api.get<{ data: AdminRoleOption[] }>("/admin/roles/options");
  return data.data;
}

function subscriptionPayload(values: Pick<AdminUserFormValues, "role" | "plan_id" | "billing_cycle" | "period_starts">) {
  if (!hasSubscriptionRole(values.role)) {
    return {};
  }

  return {
    plan_id: Number(values.plan_id),
    billing_cycle: values.billing_cycle,
    period_starts: values.period_starts,
  };
}

function initialPaymentPayload(values: AdminUserFormValues) {
  if (!hasSubscriptionRole(values.role) || !values.record_payment) {
    return {};
  }

  return {
    record_payment: true,
    payment_method: values.payment_method,
    payment_transaction_no: values.payment_transaction_no || undefined,
    payment_paid_at: values.payment_paid_at || undefined,
    payment_notes: values.payment_notes || undefined,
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
    ...initialPaymentPayload(payload),
  });
  return data.data;
}

export async function updateAdminUser(ulid: string, payload: Partial<AdminUserFormValues>): Promise<AdminUser> {
  const body: Record<string, unknown> = { ...payload };

  if (
    payload.role !== undefined
    && hasSubscriptionRole(payload.role)
    && payload.plan_id !== undefined
    && payload.billing_cycle
    && payload.period_starts
    && payload.subscription_baseline !== undefined
  ) {
    body.plan_id = Number(payload.plan_id);
    body.billing_cycle = payload.billing_cycle;
    body.period_starts = payload.period_starts;
    body.subscription_baseline = payload.subscription_baseline;
  } else {
    delete body.plan_id;
    delete body.billing_cycle;
    delete body.period_starts;
    delete body.subscription_baseline;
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
