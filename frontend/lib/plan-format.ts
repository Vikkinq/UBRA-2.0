import type { AdminPlanFeature } from "@/lib/types/admin-plans";

export function formatPlanMoney(amount: string | number | null | undefined): string {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }

  const value = typeof amount === "string" ? Number(amount) : amount;
  if (Number.isNaN(value)) {
    return "—";
  }

  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatPlanFeatureLine(feature: AdminPlanFeature): string {
  if (!feature.is_quantifiable) {
    return feature.name;
  }

  if (feature.value === null) {
    return `Unlimited ${feature.name.toLowerCase()}`;
  }

  return `${feature.value.toLocaleString()} ${feature.name.toLowerCase()}`;
}