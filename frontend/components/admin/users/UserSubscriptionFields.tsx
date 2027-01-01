"use client";

import { useMemo } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { paymentMethodOptions } from "@/lib/billing-format";
import {
  calculatePeriodEnd,
  formatBillingCycleLabel,
  getBillingAnchorDateForPreview,
  type BillingCycleValue,
} from "@/lib/subscription-period";
import type { PaymentMethodValue } from "@/lib/types/admin-billing";
import { upgradePreview, usesPaymentStart, type AdminSubscriptionPlanOption, type AdminUserFormValues } from "@/lib/types/admin-users";
import { formatPlanMoney } from "@/lib/plan-format";

type UserSubscriptionFieldsProps = {
  values: AdminUserFormValues;
  onChange: (values: AdminUserFormValues) => void;
  planOptions: AdminSubscriptionPlanOption[];
  showPaymentFields?: boolean;
  disabled?: boolean;
};

export function UserSubscriptionFields({
  values,
  onChange,
  planOptions,
  showPaymentFields = false,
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
  const prepaid = usesPaymentStart(values, selectedPlan, amount);
  const start = prepaid ? (values.record_payment ? values.payment_paid_at : "") : values.period_starts;
  const periodEnds = upgrade ? values.subscription_baseline?.period_ends : calculatePeriodEnd(
    start, values.billing_cycle, amount,
    prepaid ? start : getBillingAnchorDateForPreview(start, values.subscription_baseline?.period_starts ?? null,
      values.subscription_baseline?.billing_anchor_date ?? null),
  );

  return (
    <section className="grid max-w-2xl gap-6 rounded-xl border border-border bg-muted/20 p-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">Subscription</h2>
        <p className="text-sm text-muted-foreground">
          {prepaid ? "Paid coverage begins on the effective date of full payment." : "Plan, billing frequency, and billing period (anniversary method)."}
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="user-plan">Plan</Label>
        <Select
          value={values.plan_id ? String(values.plan_id) : ""}
          onValueChange={(next) => patch({ plan_id: next ? Number(next) : "" })}
          disabled={disabled || planOptions.length === 0}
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
          <Label htmlFor="user-billing-cycle">Frequency</Label>
          <Select
            value={values.billing_cycle}
            onValueChange={(next) => patch({ billing_cycle: (next as BillingCycleValue) ?? "monthly" })}
            disabled={disabled}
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

      <div className="grid gap-2 sm:grid-cols-2">
        <span className="grid gap-2">
          <Label htmlFor="user-period-start">{prepaid ? "Payment due date" : "Period start"}</Label>
          <Input
            id="user-period-start"
            type="date"
            value={values.period_starts}
            onChange={(e) => patch({ period_starts: e.target.value })}
            disabled={disabled}
            required
          />
        </span>
        <span className="grid gap-2">
          <Label htmlFor="user-period-end">{prepaid ? "Estimated period end" : "Period end"}</Label>
          <Input
            id="user-period-end"
            type={prepaid && !start ? "text" : "date"}
            value={periodEnds ?? ""}
            readOnly
            disabled
            className="bg-muted"
            placeholder={prepaid ? "Awaiting full payment" : amount <= 0 ? "No expiry (free plan)" : "Calculated"}
          />
        </span>
      </div>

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

      {showPaymentFields && amount > 0 ? (
        <div className="grid gap-4 border-t border-border pt-5">
          <label className="flex items-start gap-3">
            <Checkbox
              checked={values.record_payment}
              onCheckedChange={(checked) => patch({ record_payment: checked === true })}
              disabled={disabled}
            />
            <span className="grid gap-1">
              <span className="text-sm font-medium text-foreground">Record payment now</span>
              <span className="text-sm text-muted-foreground">
                Mark the first invoice of {formatPlanMoney(amount)} as paid in full.
              </span>
            </span>
          </label>

          {values.record_payment ? (
            <>
              <div className="grid gap-2 sm:grid-cols-2">
                <span className="grid gap-2">
                  <Label htmlFor="user-payment-method">Method</Label>
                  <Select
                    value={values.payment_method}
                    onValueChange={(next) => patch({ payment_method: (next as PaymentMethodValue) ?? "cash" })}
                    disabled={disabled}
                  >
                    <SelectTrigger id="user-payment-method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethodOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </span>
                <span className="grid gap-2">
                  <Label htmlFor="user-payment-paid-at">Paid at</Label>
                  <Input
                    id="user-payment-paid-at"
                    type="date"
                    value={values.payment_paid_at}
                    onChange={(e) => patch({ payment_paid_at: e.target.value })}
                    disabled={disabled}
                  />
                </span>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-payment-transaction">Transaction no.</Label>
                <Input
                  id="user-payment-transaction"
                  value={values.payment_transaction_no}
                  onChange={(e) => patch({ payment_transaction_no: e.target.value })}
                  disabled={disabled}
                  placeholder="Optional reference number"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-payment-notes">Notes</Label>
                <Textarea
                  id="user-payment-notes"
                  value={values.payment_notes}
                  onChange={(e) => patch({ payment_notes: e.target.value })}
                  disabled={disabled}
                  placeholder="Optional"
                />
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
