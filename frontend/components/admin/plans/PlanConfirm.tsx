import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import { formatPlanMoney } from "@/lib/plan-format";
import type { AdminPlanFormValues } from "@/lib/types/admin-plans";

function boolLabel(value: boolean) {
  return value ? "Yes" : "No";
}

export function planFormToPayload(values: AdminPlanFormValues) {
  return {
    name: values.name.trim(),
    slug: values.slug.trim() || undefined,
    description: values.description.trim() || undefined,
    trial_days: values.trial_days,
    is_default: values.is_default,
    is_active: values.is_active,
    is_public: values.is_public,
    sort_order: values.sort_order,
    monthly_amount: Number(values.monthly_amount),
    yearly_amount: Number(values.yearly_amount),
    features: values.features
      .filter((row) => row.enabled)
      .map((row) => ({
        feature_id: row.feature_id,
        value: row.unlimited ? null : row.value,
      })),
  };
}

export function getPlanFormSummaryFields(values: AdminPlanFormValues): ConfirmField[] {
  const included = values.features.filter((row) => row.enabled).length;

  return [
    { label: "Name", value: values.name },
    { label: "Slug", value: values.slug.trim() || "(auto)" },
    { label: "Monthly price", value: formatPlanMoney(values.monthly_amount) },
    { label: "Yearly price", value: formatPlanMoney(values.yearly_amount) },
    { label: "Default", value: boolLabel(values.is_default) },
    { label: "Active", value: boolLabel(values.is_active) },
    { label: "Public", value: boolLabel(values.is_public) },
    { label: "Features included", value: String(included) },
  ];
}

export function getPlanFormChanges(
  baseline: AdminPlanFormValues,
  values: AdminPlanFormValues,
): { changes: ConfirmChange[]; unchanged: ConfirmField[] } {
  const pairs: { key: keyof AdminPlanFormValues; label: string; format?: (v: unknown) => string }[] = [
    { key: "name", label: "Name" },
    { key: "slug", label: "Slug" },
    { key: "description", label: "Description" },
    { key: "trial_days", label: "Trial days", format: (v) => String(v) },
    { key: "sort_order", label: "Sort order", format: (v) => String(v) },
    { key: "monthly_amount", label: "Monthly price", format: (v) => formatPlanMoney(String(v)) },
    { key: "yearly_amount", label: "Yearly price", format: (v) => formatPlanMoney(String(v)) },
    { key: "is_default", label: "Default", format: (v) => boolLabel(Boolean(v)) },
    { key: "is_active", label: "Active", format: (v) => boolLabel(Boolean(v)) },
    { key: "is_public", label: "Public", format: (v) => boolLabel(Boolean(v)) },
  ];

  const changes: ConfirmChange[] = [];
  const unchanged: ConfirmField[] = [];

  for (const { key, label, format } of pairs) {
    const beforeRaw = baseline[key];
    const afterRaw = values[key];
    const before = format ? format(beforeRaw) : String(beforeRaw ?? "");
    const after = format ? format(afterRaw) : String(afterRaw ?? "");

    if (beforeRaw !== afterRaw) {
      changes.push({ label, before: before || "—", after: after || "—" });
    } else {
      unchanged.push({ label, value: after || "—" });
    }
  }

  const baselineFeatures = JSON.stringify(
    planFormToPayload(baseline).features.sort((a, b) => a.feature_id - b.feature_id),
  );
  const nextFeatures = JSON.stringify(
    planFormToPayload(values).features.sort((a, b) => a.feature_id - b.feature_id),
  );

  if (baselineFeatures !== nextFeatures) {
    changes.push({
      label: "Features",
      before: `${planFormToPayload(baseline).features.length} selected`,
      after: `${planFormToPayload(values).features.length} selected`,
    });
  }

  return { changes, unchanged };
}

export function adminPlanToFormValues(plan: {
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
  features: { id: number; is_quantifiable: boolean; value: number | null }[];
}): AdminPlanFormValues {
  return {
    name: plan.name,
    slug: plan.slug,
    description: plan.description ?? "",
    trial_days: plan.trial_days,
    is_default: plan.is_default,
    is_active: plan.is_active,
    is_public: plan.is_public,
    sort_order: plan.sort_order,
    monthly_amount: plan.monthly_amount ?? "0",
    yearly_amount: plan.yearly_amount ?? "0",
    features: plan.features.map((feature) => ({
      feature_id: feature.id,
      enabled: true,
      value: feature.value,
      unlimited: feature.is_quantifiable && feature.value === null,
    })),
  };
}