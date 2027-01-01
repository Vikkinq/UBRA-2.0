"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/components/Toast";
import { recordAdminPayment } from "@/lib/api/admin-billing";
import { paymentMethodOptions } from "@/lib/billing-format";
import { formatPlanMoney } from "@/lib/plan-format";
import { todayDateInputValue } from "@/lib/subscription-period";
import type { AdminInvoice, AdminPaymentFormValues, PaymentMethodValue } from "@/lib/types/admin-billing";

type RecordPaymentDialogProps = {
  invoice: AdminInvoice;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRecorded: () => void;
};

function initialValues(invoice: AdminInvoice): AdminPaymentFormValues {
  return {
    amount: invoice.balance,
    method: "cash",
    transaction_no: "",
    paid_at: todayDateInputValue(),
    notes: "",
  };
}

export function RecordPaymentDialog({ invoice, open, onOpenChange, onRecorded }: RecordPaymentDialogProps) {
  const [values, setValues] = useState<AdminPaymentFormValues>(() => initialValues(invoice));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues(initialValues(invoice));
      setError(null);
    }
  }, [open, invoice]);

  function patch(partial: Partial<AdminPaymentFormValues>) {
    setValues((prev) => ({ ...prev, ...partial }));
  }

  const amount = Number(values.amount);
  const balance = Number(invoice.balance);
  const amountValid = values.amount !== "" && amount > 0 && amount <= balance;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amountValid) return;

    setSubmitting(true);
    setError(null);
    try {
      await recordAdminPayment(invoice.ulid, values);
      onRecorded();
      onOpenChange(false);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Record payment</DialogTitle>
            <DialogDescription>
              {invoice.invoice_code} · Balance {formatPlanMoney(invoice.balance)}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2 sm:grid-cols-2">
            <span className="grid gap-2">
              <Label htmlFor="payment-amount">Amount</Label>
              <Input
                id="payment-amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                max={invoice.balance}
                step="0.01"
                value={values.amount}
                onChange={(e) => patch({ amount: e.target.value })}
                disabled={submitting}
                required
              />
            </span>
            <span className="grid gap-2">
              <Label htmlFor="payment-method">Method</Label>
              <Select
                value={values.method}
                onValueChange={(next) => patch({ method: (next as PaymentMethodValue) ?? "cash" })}
                disabled={submitting}
              >
                <SelectTrigger id="payment-method">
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
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <span className="grid gap-2">
              <Label htmlFor="payment-paid-at">Paid at</Label>
              <Input
                id="payment-paid-at"
                type="date"
                value={values.paid_at}
                onChange={(e) => patch({ paid_at: e.target.value })}
                disabled={submitting}
              />
            </span>
            <span className="grid gap-2">
              <Label htmlFor="payment-transaction">Transaction no.</Label>
              <Input
                id="payment-transaction"
                value={values.transaction_no}
                onChange={(e) => patch({ transaction_no: e.target.value })}
                disabled={submitting}
                placeholder="Optional"
              />
            </span>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="payment-notes">Notes</Label>
            <Textarea
              id="payment-notes"
              value={values.notes}
              onChange={(e) => patch({ notes: e.target.value })}
              disabled={submitting}
              placeholder="Optional"
            />
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={submitting} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !amountValid}>
              {submitting ? "Recording..." : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
