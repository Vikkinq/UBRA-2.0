import { api } from "@/lib/api";
import type { AdminFeature, AdminFeatureFormValues, AdminFeaturesListResponse } from "@/lib/types/admin-features";

export type AdminFeaturesListParams = {
  page?: number;
  perPage?: number;
  search?: string;
  type?: string;
  quantifiable?: "yes" | "no";
  status?: "active" | "inactive";
};

export async function fetchAdminFeatures(params: AdminFeaturesListParams = {}): Promise<AdminFeaturesListResponse> {
  const { data } = await api.get<AdminFeaturesListResponse>("/admin/features", { params });
  return data;
}

export async function fetchAdminFeature(id: number): Promise<AdminFeature> {
  const { data } = await api.get<{ data: AdminFeature }>(`/admin/features/${id}`);
  return data.data;
}

export async function createAdminFeature(payload: AdminFeatureFormValues): Promise<AdminFeature> {
  const { data } = await api.post<{ data: AdminFeature }>("/admin/features", toPayload(payload));
  return data.data;
}

export async function updateAdminFeature(id: number, payload: AdminFeatureFormValues): Promise<AdminFeature> {
  const { data } = await api.put<{ data: AdminFeature }>(`/admin/features/${id}`, toPayload(payload));
  return data.data;
}

export async function deleteAdminFeature(id: number): Promise<void> {
  await api.delete(`/admin/features/${id}`);
}

function toPayload(values: AdminFeatureFormValues) {
  return {
    key: values.key,
    name: values.name,
    description: values.description || undefined,
    type: values.type,
    is_quantifiable: values.is_quantifiable,
    price: values.price.trim() ? Number(values.price) : null,
    group: values.group || undefined,
    sort_order: values.sort_order,
    is_active: values.is_active,
  };
}