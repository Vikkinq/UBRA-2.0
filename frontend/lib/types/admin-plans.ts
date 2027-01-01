export type AdminPlanFeature = {
  id: number;
  key: string;
  name: string;
  group: string | null;
  is_quantifiable: boolean;
  value: number | null;
};

export type AdminPlan = {
  ulid: string;
  plan_code: string;
  name: string;
  slug: string;
  description: string | null;
  trial_days: number;
  is_default: boolean;
  is_active: boolean;
  is_public: boolean;
  sort_order: number;
  monthly_amount: string | null;
  yearly_amount: string | null;
  features: AdminPlanFeature[];
  features_count: number;
  created_at: string | null;
  updated_at: string | null;
  deleted_at?: string | null;
};

export type AdminPlanFormValues = {
  name: string;
  slug: string;
  description: string;
  trial_days: number;
  is_default: boolean;
  is_active: boolean;
  is_public: boolean;
  sort_order: number;
  monthly_amount: string;
  yearly_amount: string;
  features: { feature_id: number; value: number | null; unlimited: boolean; enabled: boolean }[];
};

export const emptyAdminPlanFormValues: AdminPlanFormValues = {
  name: "",
  slug: "",
  description: "",
  trial_days: 0,
  is_default: false,
  is_active: true,
  is_public: true,
  sort_order: 0,
  monthly_amount: "0",
  yearly_amount: "0",
  features: [],
};

export type AdminPlansListResponse = {
  data: AdminPlan[];
  meta: { total: number };
};

export type FeatureOption = {
  id: number;
  key: string;
  name: string;
  group: string | null;
  is_quantifiable: boolean;
  type: string;
};