import type { UpgradeAdjustment } from "@/lib/types/admin-billing";
import type { BillingCycleValue } from "@/lib/subscription-period";
import type { PaginationMeta } from "@/lib/types/job-applications";

export type SubscriptionStatusValue =
  | "pending"
  | "active"
  | "expired"
  | "suspended"
  | "cancelled"
  | "closed";

export type AdminSubscriptionUser = {
  ulid: string;
  user_code: string;
  name: string;
  email: string;
};

export type AdminSubscriptionPlan = {
  ulid: string;
  name: string;
  slug: string;
};

export type RenewalPreview =
  | { message: string; invoice?: string; adjustments?: UpgradeAdjustment[] }
  | { start: string; end: string; amount: string; recurring: string; adjustments: UpgradeAdjustment[] };

export type AdminSubscription = {
  approval?: {
    state: "awaiting" | "ready" | "review";
    message: string;
    due_on: string | null;
    start?: string;
    end?: string;
  } | null;
  renewal?: RenewalPreview | null;
  ulid: string;
  subscription_code: string;
  status: SubscriptionStatusValue;
  billing_cycle: BillingCycleValue;
  amount: string;
  period_starts: string | null;
  period_ends: string | null;
  trial_ends_at: string | null;
  cancelled_at: string | null;
  user?: AdminSubscriptionUser;
  plan?: AdminSubscriptionPlan;
  created_at: string | null;
  updated_at: string | null;
};

export type AdminSubscriptionsListMeta = PaginationMeta & {
  filterPlans: { id: number; name: string }[];
};

export type AdminSubscriptionsListResponse = {
  data: AdminSubscription[];
  meta: AdminSubscriptionsListMeta;
};
