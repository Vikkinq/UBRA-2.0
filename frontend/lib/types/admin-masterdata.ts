import type { PaginationMeta } from "@/lib/types/job-applications";
import type { MasterdataTabId } from "@/lib/masterdata-tabs";

export type MasterdataIndustryRef = {
  id: number;
  name: string;
} | null;

export type KeyedMasterdataRecord = {
  id: number;
  name: string;
  key: string;
  sort_order: number;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
};

export type CompanyMasterdataRecord = {
  id: number;
  name: string;
  industry_id: number | null;
  website: string | null;
  logo_url: string | null;
  industry?: MasterdataIndustryRef;
  created_at: string | null;
  updated_at: string | null;
};

export type MasterdataRecord = KeyedMasterdataRecord | CompanyMasterdataRecord;

export type MasterdataListResponse = {
  data: MasterdataRecord[];
  meta: PaginationMeta;
};

export type IndustryOption = {
  id: number;
  name: string;
};

export type MasterdataFormValues = Record<string, string | number | boolean>;

export function emptyKeyedFormValues(): MasterdataFormValues {
  return {
    name: "",
    key: "",
    sort_order: 0,
    is_active: true,
  };
}

export function emptyCompanyFormValues(): MasterdataFormValues {
  return {
    name: "",
    industry_id: "",
    website: "",
    logo_url: "",
  };
}

export function recordToFormValues(tab: MasterdataTabId, record: MasterdataRecord): MasterdataFormValues {
  if (tab === "companies") {
    const company = record as CompanyMasterdataRecord;
    return {
      name: company.name,
      industry_id: company.industry_id?.toString() ?? "",
      website: company.website ?? "",
      logo_url: company.logo_url ?? "",
    };
  }

  const keyed = record as KeyedMasterdataRecord;
  return {
    name: keyed.name,
    key: keyed.key,
    sort_order: keyed.sort_order,
    is_active: keyed.is_active,
  };
}