"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { StatusBadge } from "@/components/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage } from "@/components/Toast";
import { fetchAdminInvoices, fetchAdminPayments } from "@/lib/api/admin-billing";
import { formatInvoiceStatus, formatInvoiceType, formatPaymentMethod } from "@/lib/billing-format";
import { formatBillingDate as formatDate } from "@/lib/subscription-period";
import { formatPlanMoney } from "@/lib/plan-format";
import type { AdminInvoice, AdminPayment } from "@/lib/types/admin-billing";

type SubscriptionBillingHistoryProps = {
  subscriptionUlid: string;
  canViewInvoices: boolean;
  canViewPayments: boolean;
};

export function SubscriptionBillingHistory({
  subscriptionUlid,
  canViewInvoices,
  canViewPayments,
}: SubscriptionBillingHistoryProps) {
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      canViewInvoices
        ? fetchAdminInvoices({ subscription: subscriptionUlid, perPage: 50 }).then((res) => res.data)
        : Promise.resolve([]),
      canViewPayments
        ? fetchAdminPayments({ subscription: subscriptionUlid, perPage: 50 }).then((res) => res.data)
        : Promise.resolve([]),
    ])
      .then(([invoiceRows, paymentRows]) => {
        if (cancelled) return;
        setInvoices(invoiceRows);
        setPayments(paymentRows);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [subscriptionUlid, canViewInvoices, canViewPayments]);

  if (!canViewInvoices && !canViewPayments) {
    return null;
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading billing history…</p>;
  }

  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {canViewInvoices ? (
        <section className="space-y-2">
          <h3 className="text-sm font-medium text-foreground">Invoices</h3>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No invoices yet.</p>
          ) : (
            <div className="rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.ulid}>
                      <TableCell>
                        <Link
                          href={`/admin/billings/${invoice.ulid}`}
                          className="font-mono text-xs text-primary underline-offset-4 hover:underline"
                        >
                          {invoice.invoice_code}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatInvoiceType(invoice.type)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatPlanMoney(invoice.total)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatPlanMoney(invoice.balance)}</TableCell>
                      <TableCell>
                        <StatusBadge status={formatInvoiceStatus(invoice.status)} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(invoice.due_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      ) : null}

      {canViewPayments ? (
        <section className="space-y-2">
          <h3 className="text-sm font-medium text-foreground">Payments</h3>
          {payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments yet.</p>
          ) : (
            <div className="rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Paid at</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.ulid}>
                      <TableCell>
                        <code className="text-xs">{payment.payment_code}</code>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs text-muted-foreground">{payment.invoice?.invoice_code ?? "—"}</code>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatPlanMoney(payment.amount)}</TableCell>
                      <TableCell>{formatPaymentMethod(payment.method)}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(payment.paid_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
