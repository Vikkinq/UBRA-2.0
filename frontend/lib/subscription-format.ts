import type { SubscriptionStatusValue } from "@/lib/types/admin-subscriptions";
import { formatBillingCycleLabel, type BillingCycleValue } from "@/lib/subscription-period";
import { formatPlanMoney } from "@/lib/plan-format";

export function formatSubscriptionStatus(status: SubscriptionStatusValue): string {
  const labels: Record<SubscriptionStatusValue, string> = {
    pending: "Pending",
    active: "Active",
    expired: "Expired",
    suspended: "Suspended",
    cancelled: "Cancelled",
    closed: "Closed",
  };

  return labels[status] ?? status;
}

export function subscriptionStatusBadgeLabel(status: SubscriptionStatusValue): string {
  return formatSubscriptionStatus(status);
}

export function formatSubscriptionBillingCycle(cycle: BillingCycleValue): string {
  return formatBillingCycleLabel(cycle);
}

export function formatSubscriptionPeriod(
  periodStarts: string | null,
  periodEnds: string | null,
): string {
  if (!periodStarts) {
    return "—";
  }

  if (!periodEnds) {
    return `${periodStarts} → No expiry`;
  }

  return `${periodStarts} → ${periodEnds}`;
}

export function formatSubscriptionAmount(amount: string): string {
  return formatPlanMoney(amount);
}