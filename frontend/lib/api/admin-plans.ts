import { api } from "@/lib/api";
import type { AdminPlan, AdminPlansListResponse, FeatureOption } from "@/lib/types/admin-plans";

export type AdminPlansListParams = {
  search?: string;
  status?: "active" | "inactive";
  visibility?: "public" | "hidden";
  trashed?: "only" | "";
};

export type AdminPlanPayload = {
  name: string;
  slug?: string;
  description?: string;
  trial_days: number;
  is_default: boolean;
  is_active: boolean;
  is_public: boolean;
  sort_order: number;
  monthly_amount: number;
  yearly_amount: number;
  features: { feature_id: number; value: number | null }[];
};

export async function fetchAdminPlans(params: AdminPlansListParams = {}): Promise<AdminPlansListResponse> {
  const { data } = await api.get<AdminPlansListResponse>("/admin/plans", { params });
  return data;
}

export async function fetchAdminPlan(id: number): Promise<AdminPlan> {
  const { data } = await api.get<{ data: AdminPlan }>(`/admin/plans/${id}`);
  return data.data;
}

export async function fetchAdminFeatureOptions(): Promise<FeatureOption[]> {
  const { data } = await api.get<{ data: FeatureOption[] }>("/admin/features/options");
  return data.data;
}

export async function createAdminPlan(payload: AdminPlanPayload): Promise<AdminPlan> {
  const { data } = await api.post<{ data: AdminPlan }>("/admin/plans", payload);
  return data.data;
}

export async function updateAdminPlan(id: number, payload: AdminPlanPayload): Promise<AdminPlan> {
  const { data } = await api.put<{ data: AdminPlan }>(`/admin/plans/${id}`, payload);
  return data.data;
}

export async function deleteAdminPlan(id: number): Promise<void> {
  await api.delete(`/admin/plans/${id}`);
}

export async function restoreAdminPlan(id: number): Promise<AdminPlan> {
  const { data } = await api.patch<{ data: AdminPlan }>(`/admin/plans/${id}/restore`);
  return data.data;
}