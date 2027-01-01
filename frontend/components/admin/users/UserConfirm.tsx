import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import { formatAccountStatus, formatAdminRole } from "@/lib/admin-user-format";
import { formatPlanMoney } from "@/lib/plan-format";
import {
  calculatePeriodEnd,
  formatBillingCycleLabel,
  getBillingAnchorDateForPreview,
} from "@/lib/subscription-period";
import { formatPaymentMethod } from "@/lib/billing-format";
import type { AdminRoleOption, AdminSubscriptionPlanOption, AdminUserFormValues } from "@/lib/types/admin-users";
import { hasSubscriptionRole, upgradePreview, usesPaymentStart } from "@/lib/types/admin-users";

function display(value: string | null | undefined, fallback = "—") {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

function planLabel(planId: number | "", planOptions: AdminSubscriptionPlanOption[]) {
  if (planId === "") return "—";
  return planOptions.find((plan) => plan.id === planId)?.name ?? String(planId);
}

function subscriptionAmount(values: AdminUserFormValues, planOptions: AdminSubscriptionPlanOption[]) {
  const plan = planOptions.find((row) => row.id === values.plan_id);
  if (!plan) return 0;
  const price = plan.prices.find((row) => row.billing_cycle === values.billing_cycle);
  return price ? Number(price.amount) : 0;
}

function subscriptionSummary(values: AdminUserFormValues, planOptions: AdminSubscriptionPlanOption[]) {
  const amount = subscriptionAmount(values, planOptions);
  const prepaid = usesPaymentStart(values, planOptions.find((plan) => plan.id === values.plan_id), amount);
  const start = prepaid ? (values.record_payment ? values.payment_paid_at : "") : values.period_starts;
  const upgrade = upgradePreview(values, planOptions);
  const periodEnd = upgrade ? values.subscription_baseline?.period_ends : calculatePeriodEnd(
    start,
    values.billing_cycle,
    amount,
    prepaid ? start : getBillingAnchorDateForPreview(
      start,
      values.subscription_baseline?.period_starts ?? null,
      values.subscription_baseline?.billing_anchor_date ?? null,
    ),
  );

  return [
    `Plan: ${planLabel(values.plan_id, planOptions)}`,
    `Frequency: ${formatBillingCycleLabel(values.billing_cycle)}`,
    `Amount: ${formatPlanMoney(amount)}`,
    ...(upgrade && "amount" in upgrade ? [`Effective immediately · Estimated charge at renewal: ${formatPlanMoney(upgrade.amount)}`] : []),
    ...(prepaid ? [`Payment due: ${values.period_starts}`] : []),
    prepaid && !start ? "Coverage starts on full payment" : `Period: ${start || "—"} → ${periodEnd ?? "No expiry"}`,
  ].join(" · ");
}

export function getUserFormSummaryFields(
  values: AdminUserFormValues,
  roleOptions: AdminRoleOption[],
  planOptions: AdminSubscriptionPlanOption[],
): ConfirmField[] {
  const roleLabel =
    roleOptions.find((r) => r.name === values.role)?.name ?? values.role;

  const withSubscription = hasSubscriptionRole(values.role);
  const withPayment = withSubscription && values.record_payment && subscriptionAmount(values, planOptions) > 0;

  return [
    { label: "Name", value: values.name },
    { label: "Email", value: values.email },
    { label: "Username", value: display(values.username) },
    { label: "Contact", value: display(values.contact) },
    { label: "Role", value: formatAdminRole(roleLabel) },
    ...(withSubscription ? [{ label: "Subscription", value: subscriptionSummary(values, planOptions) }] : []),
    ...(withPayment ? [{ label: "Initial payment", value: paymentSummary(values, planOptions) }] : []),
    { label: "Password", value: "••••••••" },
  ];
}

function paymentSummary(values: AdminUserFormValues, planOptions: AdminSubscriptionPlanOption[]) {
  return [
    `Amount: ${formatPlanMoney(subscriptionAmount(values, planOptions))}`,
    `Method: ${formatPaymentMethod(values.payment_method)}`,
    `Paid at: ${values.payment_paid_at || "Today"}`,
    ...(values.payment_transaction_no.trim() ? [`Ref: ${values.payment_transaction_no.trim()}`] : []),
  ].join(" · ");
}

export function getUserFormChanges(
  baseline: AdminUserFormValues,
  values: AdminUserFormValues,
  planOptions: AdminSubscriptionPlanOption[],
): { changes: ConfirmChange[]; unchanged: ConfirmField[] } {
  const pairs: { key: keyof AdminUserFormValues; label: string; mask?: boolean }[] = [
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "username", label: "Username" },
    { key: "contact", label: "Contact" },
    { key: "role", label: "Role" },
    { key: "status", label: "Status" },
  ];

  const changes: ConfirmChange[] = [];
  const unchanged: ConfirmField[] = [];

  for (const { key, label } of pairs) {
    const beforeRaw = baseline[key];
    const afterRaw = values[key];
    const before =
      key === "role"
        ? formatAdminRole(String(beforeRaw))
        : key === "status"
          ? formatAccountStatus(String(beforeRaw))
          : display(String(beforeRaw ?? ""));
    const after =
      key === "role"
        ? formatAdminRole(String(afterRaw))
        : key === "status"
          ? formatAccountStatus(String(afterRaw))
          : display(String(afterRaw ?? ""));

    if (beforeRaw !== afterRaw) {
      changes.push({ label, before, after });
    } else {
      unchanged.push({ label, value: after });
    }
  }

  const subscriptionKeys: (keyof AdminUserFormValues)[] = ["plan_id", "billing_cycle", "period_starts"];
  const subscriptionChanged = subscriptionKeys.some((key) => baseline[key] !== values[key]);

  if (hasSubscriptionRole(values.role)) {
    const shouldSyncSubscription =
      !hasSubscriptionRole(baseline.role) || !baseline.subscription_baseline || subscriptionChanged;

    if (shouldSyncSubscription) {
      changes.push({
        label: "Subscription",
        before: baseline.subscription_baseline
          ? subscriptionSummary(baseline, planOptions)
          : "No current subscription",
        after: subscriptionSummary(values, planOptions),
      });
    }
  }

  if (values.password.trim()) {
    changes.push({ label: "Password", before: "(unchanged)", after: "(new password set)" });
  }

  return { changes, unchanged };
}
