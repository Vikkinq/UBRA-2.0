import { api } from "@/lib/api";
import type { MasterdataTabId } from "@/lib/masterdata-tabs";
import type {
  IndustryOption,
  MasterdataFormValues,
  MasterdataListResponse,
  MasterdataRecord,
} from "@/lib/types/admin-masterdata";

export type MasterdataListParams = {
  page?: number;
  perPage?: number;
  search?: string;
  status?: "active" | "inactive";
  industry_id?: number;
};

export async function fetchMasterdataList(
  type: MasterdataTabId,
  params: MasterdataListParams = {},
): Promise<MasterdataListResponse> {
  const { data } = await api.get<MasterdataListResponse>(`/admin/masterdata/${type}`, { params });
  return data;
}

export async function createMasterdataRecord(
  type: MasterdataTabId,
  payload: MasterdataFormValues,
): Promise<MasterdataRecord> {
  const { data } = await api.post<{ data: MasterdataRecord }>(
    `/admin/masterdata/${type}`,
    toPayload(type, payload, "create"),
  );
  return data.data;
}

export async function updateMasterdataRecord(
  type: MasterdataTabId,
  id: number,
  payload: MasterdataFormValues,
): Promise<MasterdataRecord> {
  const body = toPayload(type, payload, "update");
  const { data } = await api.put<{ data: MasterdataRecord }>(`/admin/masterdata/${type}/${id}`, body);
  return data.data;
}

export async function deleteMasterdataRecord(type: MasterdataTabId, id: number): Promise<void> {
  await api.delete(`/admin/masterdata/${type}/${id}`);
}

export async function fetchIndustryOptions(): Promise<IndustryOption[]> {
  const { data } = await api.get<{ data: IndustryOption[] }>("/admin/masterdata/industries/options");
  return data.data;
}

function toPayload(type: MasterdataTabId, values: MasterdataFormValues, mode: "create" | "update") {
  if (type === "companies") {
    return {
      name: String(values.name).trim(),
      industry_id: values.industry_id ? Number(values.industry_id) : null,
      website: String(values.website || "").trim() || null,
      logo_url: String(values.logo_url || "").trim() || null,
    };
  }

  const payload: Record<string, unknown> = {
    name: String(values.name).trim(),
    sort_order: Number(values.sort_order ?? 0),
    is_active: values.is_active === true,
  };

  if (mode === "create") {
    const key = String(values.key || "").trim();
    if (key) {
      payload.key = key;
    }
  }

  return payload;
}