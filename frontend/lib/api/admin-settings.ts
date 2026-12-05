import { api } from "@/lib/api";
import type { SystemSettingsListResponse, SystemSettingRecord } from "@/lib/types/admin-settings";

export type SystemSettingsListParams = {
  category?: "general" | "document_number";
};

export async function fetchSystemSettings(
  params: SystemSettingsListParams = {},
): Promise<SystemSettingRecord[]> {
  const { data } = await api.get<SystemSettingsListResponse>("/admin/settings", { params });
  return data.data;
}

export type BulkSystemSettingUpdate = {
  id: number;
  value: string | null;
};

export async function bulkUpdateSystemSettings(
  settings: BulkSystemSettingUpdate[],
): Promise<SystemSettingRecord[]> {
  const { data } = await api.patch<{ data: SystemSettingRecord[]; message: string }>("/admin/settings/bulk", {
    settings,
  });
  return data.data;
}