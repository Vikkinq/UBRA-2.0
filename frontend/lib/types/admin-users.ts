import type { PaginationMeta } from "@/lib/types/job-applications";
import type { PaymentMethodValue } from "@/lib/types/admin-billing";
import type { BillingCycleValue } from "@/lib/subscription-period";
import { todayDateInputValue } from "@/lib/subscription-period";

export type AdminUserStatus = "active" | "suspended";

export type AdminUserCounts = {
  applications: number;
  interviews: number;
  documents: number;
};

export type UpgradeWindow = { reason: string } | { remaining: number; days: number };

export type AdminUser = {
  upgrade_window?: UpgradeWindow | null;
  ulid: string;
  user_code: string;
  name: string;
  username: string | null;
  email: string;
  contact: string | null;
  avatar_url: string | null;
  status: AdminUserStatus;
  role: string | null;
  roles: string[];
  counts?: AdminUserCounts;
  created_at: string | null;
  updated_at: string | null;
  deleted_at?: string | null;
  subscription?: AdminUserSubscription | null;
};

export type AdminRoleOption = {
  id: number;
  name: string;
};

export type AdminSubscriptionPlanOption = {
  id: number;
  name: string;
  slug: string;
  is_default: boolean;
  trial_days: number;
  prices: { billing_cycle: BillingCycleValue; amount: string }[];
};

export type AdminUserSubscription = {
  ulid: string;
  subscription_code: string;
  plan_id: number;
  plan_name: string | null;
  billing_cycle: BillingCycleValue;
  amount: string;
  status: string;
  payment_due: string | null;
  period_starts: string | null;
  billing_anchor_date: string | null;
  period_ends: string | null;
};

export type AdminUserSubscriptionBaseline = Pick<
  AdminUserSubscription,
  "ulid" | "plan_id" | "billing_cycle" | "amount" | "status" | "payment_due" | "period_starts" | "billing_anchor_date" | "period_ends"
>;

export type AdminUsersListResponse = {
  data: AdminUser[];
  meta: PaginationMeta;
};

export type AdminUserFormValues = {
  name: string;
  email: string;
  username: string;
  contact: string;
  role: string;
  password: string;
  password_confirmation: string;
  status: AdminUserStatus;
  plan_id: number | "";
  billing_cycle: BillingCycleValue;
  period_starts: string;
  upgrade_window?: UpgradeWindow | null;
  subscription_baseline: AdminUserSubscriptionBaseline | null;
  record_payment: boolean;
  payment_method: PaymentMethodValue;
  payment_transaction_no: string;
  payment_paid_at: string;
  payment_notes: string;
};

export const emptyAdminUserFormValues: AdminUserFormValues = {
  name: "",
  email: "",
  username: "",
  contact: "",
  role: "user",
  password: "",
  password_confirmation: "",
  status: "active",
  plan_id: "",
  billing_cycle: "monthly",
  period_starts: todayDateInputValue(),
  subscription_baseline: null,
  record_payment: false,
  payment_method: "cash",
  payment_transaction_no: "",
  payment_paid_at: todayDateInputValue(),
  payment_notes: "",
};

export function hasSubscriptionRole(role: string): boolean {
  return role === "user";
}

export function usesPaymentStart(values: AdminUserFormValues, plan: AdminSubscriptionPlanOption | null | undefined, amount: number) {
  const current = values.subscription_baseline;
  return amount > 0 && plan?.trial_days === 0 &&
    (!current || Number(current.amount) === 0 || (current.status === "pending" && !current.period_starts));
}

export function upgradePreview(
  values: AdminUserFormValues,
  plans: AdminSubscriptionPlanOption[],
): { reason: string } | { amount: number } | null {
  const current = values.subscription_baseline;
  if (!current || Number(current.amount) <= 0 || current.billing_cycle !== values.billing_cycle ||
      current.plan_id === values.plan_id || !hasSubscriptionRole(values.role)) return null;

  const plan = plans.find((option) => option.id === values.plan_id);
  const price = plan?.prices.find((row) => row.billing_cycle === values.billing_cycle);
  if (!plan || !price) return null;
  const difference = Math.round(Number(price.amount) * 100) - Math.round(Number(current.amount) * 100);
  if (difference <= 0) return null;

  const window = values.upgrade_window;
  if (!window) return { reason: "Refresh to check paid coverage." };
  if ("reason" in window) return window;
  if (plan.trial_days || values.period_starts !== current.period_starts) {
    return { reason: "Choose a plan without a trial and keep the current period start." };
  }
  return { amount: Math.round(difference * window.remaining / window.days) / 100 };
}
