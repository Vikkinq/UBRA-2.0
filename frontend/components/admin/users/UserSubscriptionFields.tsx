"use client";

import { useMemo } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  calculatePeriodEnd,
  formatBillingCycleLabel,
  getBillingAnchorDateForPreview,
  type BillingCycleValue,
} from "@/lib/subscription-period";
import { upgradePreview, requiresInitialApproval, type AdminSubscriptionPlanOption, type AdminUserFormValues } from "@/lib/types/admin-users";
import { formatPlanMoney } from "@/lib/plan-format";

type UserSubscriptionFieldsProps = {
  values: AdminUserFormValues;
  onChange: (values: AdminUserFormValues) => void;
  planOptions: AdminSubscriptionPlanOption[];
  disabled?: boolean;
};

export function UserSubscriptionFields({
  values,
  onChange,
  planOptions,
  disabled = false,
}: UserSubscriptionFieldsProps) {
  function patch(partial: Partial<AdminUserFormValues>) {
    onChange({ ...values, ...partial });
  }

  const selectedPlan = useMemo(
    () => planOptions.find((plan) => plan.id === values.plan_id) ?? null,
    [planOptions, values.plan_id],
  );

  const amount = useMemo(() => {
    if (!selectedPlan) return 0;
    const price = selectedPlan.prices.find((row) => row.billing_cycle === values.billing_cycle);
    return price ? Number(price.amount) : 0;
  }, [selectedPlan, values.billing_cycle]);

  const upgrade = upgradePreview(values, planOptions);
  const active = values.subscription_baseline?.status === "active" ? values.subscription_baseline : null;
  const prepaid = requiresInitialApproval(values, selectedPlan, amount);
  const start = values.period_starts;
  const pending = values.subscription_baseline?.status === "pending";
  const awaitingApproval = prepaid && !!values.subscription_baseline;
  const periodEnds = active ? active.period_ends : calculatePeriodEnd(
    start, values.billing_cycle, amount,
    getBillingAnchorDateForPreview(start, values.subscription_baseline?.period_starts ?? null,
      values.subscription_baseline?.billing_anchor_date ?? null),
  );

  return (
    <section className="grid max-w-2xl gap-6 rounded-xl border border-border bg-muted/20 p-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">Subscription</h2>
        <p className="text-sm text-muted-foreground">
          {prepaid ? "Coverage requires full payment and approval in Subscriptions." : "Plan, billing frequency, and billing period (anniversary method)."}
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="user-plan">Plan</Label>
        <Select
          value={values.plan_id ? String(values.plan_id) : ""}
          onValueChange={(next) => patch({ plan_id: next ? Number(next) : "" })}
          disabled={disabled || pending || planOptions.length === 0}
        >
          <SelectTrigger id="user-plan">
            <SelectValue placeholder="Select plan" />
          </SelectTrigger>
          <SelectContent>
            {planOptions.map((plan) => (
              <SelectItem key={plan.id} value={String(plan.id)}>
                {plan.name}
                {plan.is_default ? " (default)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <span className="grid gap-2">
          <Label htmlFor="user-billing-cycle">
            Frequency{values.subscription_baseline ? " (fixed)" : ""}
          </Label>
          <Select
            value={values.billing_cycle}
            onValueChange={(next) => patch({ billing_cycle: (next as BillingCycleValue) ?? "monthly" })}
            disabled={disabled || values.subscription_baseline !== null}
          >
            <SelectTrigger id="user-billing-cycle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">{formatBillingCycleLabel("monthly")}</SelectItem>
              <SelectItem value="yearly">{formatBillingCycleLabel("yearly")}</SelectItem>
            </SelectContent>
          </Select>
        </span>

        <span className="grid gap-2">
          <Label htmlFor="user-amount">Amount</Label>
          <Input id="user-amount" value={formatPlanMoney(amount)} disabled readOnly className="bg-muted" />
        </span>
      </div>

      {awaitingApproval ? (
        <p className="text-sm text-muted-foreground">Review the initial invoice and coverage in Subscriptions.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <span className="grid gap-2">
            <Label htmlFor="user-period-start">Start Date</Label>
            <Input
              id="user-period-start"
              type="date"
              value={active ? active.period_starts ?? "" : values.period_starts}
              readOnly={!!active || pending}
              className={active || pending ? "bg-muted" : undefined}
              onChange={(e) => patch({ period_starts: e.target.value })}
              disabled={disabled}
              required={!active && !pending}
            />
          </span>
          <span className="grid gap-2">
            <Label htmlFor="user-period-end">End Date</Label>
            <Input id="user-period-end" type={periodEnds ? "date" : "text"}
              value={periodEnds ?? ""} readOnly className="bg-muted"
              placeholder={amount <= 0 ? "No expiry" : "—"} />
          </span>
        </div>
      )}

      {upgrade && (
        "reason" in upgrade ? (
          <p role="alert" className="text-sm text-destructive">{upgrade.reason}</p>
        ) : (
          <div role="status" className="rounded-lg border bg-background p-4 text-sm">
            <p className="font-medium">{formatPlanMoney(amount)} recurring · effective immediately</p>
            <p className="mt-1 text-muted-foreground">
              Estimated upgrade charge of {formatPlanMoney(upgrade.amount)} on the next renewal invoice.
              Your billing anniversary stays the same.
            </p>
          </div>
        )
      )}
    </section>
  );
}
