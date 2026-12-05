import type { PaginationMeta } from "@/lib/types/job-applications";

export type AdminFeature = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  type: "recurring" | "non_recurring";
  is_quantifiable: boolean;
  price: string | null;
  group: string | null;
  sort_order: number;
  is_active: boolean;
  plans_count: number;
  created_at: string | null;
  updated_at: string | null;
};

export type AdminFeatureFormValues = {
  key: string;
  name: string;
  description: string;
  type: "recurring" | "non_recurring";
  is_quantifiable: boolean;
  price: string;
  group: string;
  sort_order: number;
  is_active: boolean;
};

export const emptyAdminFeatureFormValues: AdminFeatureFormValues = {
  key: "",
  name: "",
  description: "",
  type: "recurring",
  is_quantifiable: false,
  price: "",
  group: "",
  sort_order: 0,
  is_active: true,
};

export type AdminFeaturesListResponse = {
  data: AdminFeature[];
  meta: PaginationMeta;
};