"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Ban, BadgeCheck, Inbox, Wallet } from "lucide-react";

import { useAdminBreadcrumbTrail } from "@/components/admin/AdminBreadcrumbContext";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { InvoiceActionDialog } from "@/components/admin/billings/InvoiceActionDialog";
import { RecordPaymentDialog } from "@/components/admin/billings/RecordPaymentDialog";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage, notify } from "@/components/Toast";
import { cancelAdminInvoice, fetchAdminInvoice, waiveAdminInvoice } from "@/lib/api/admin-billing";
import {
  formatInvoiceStatus,
  formatInvoiceType,
  formatPaymentMethod,
  isInvoiceOpen,
} from "@/lib/billing-format";
import { formatBillingDate as formatDate, formatBillingDateTime as formatDateTime } from "@/lib/subscription-period";
import { getInitials } from "@/lib/format";
import { hasPermission } from "@/lib/has-permission";
import { formatPlanMoney } from "@/lib/plan-format";
import { useUser } from "@/lib/session";
import { formatSubscriptionBillingCycle, subscriptionStatusBadgeLabel } from "@/lib/subscription-format";
import type { AdminInvoice } from "@/lib/types/admin-billing";

type PendingAction = "cancel" | "waive" | null;

export default function AdminInvoiceShowPage() {
  const params = useParams<{ ulid: string }>();
  const invoiceUlid = params.ulid;

  const actor = useUser();
  const [invoice, setInvoice] = useState<AdminInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadInvoice = useCallback(async () => {
    if (!invoiceUlid) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setError(null);
    try {
      setInvoice(await fetchAdminInvoice(invoiceUlid));
    } catch (err) {
      const message = getApiErrorMessage(err);
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404 || message.toLowerCase().includes("not found")) {
        setNotFound(true);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [invoiceUlid]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const breadcrumbTrail = useMemo(() => {
    return [
      { label: "Billings", href: "/admin/billings" },
      ...(invoice
        ? [{ label: invoice.invoice_code, href: `/admin/billings/${invoice.ulid}` }]
        : loading
          ? [{ label: "…" }]
          : []),
      { label: "Details" },
    ];
  }, [invoice, loading]);

  useAdminBreadcrumbTrail(breadcrumbTrail);

  const canRecordPayment = hasPermission(actor, "create.payments");
  const canManageInvoice = hasPermission(actor, "create.billings");
  const canViewSubscription = hasPermission(actor, "view.subscriptions");

  async function handleAction(notes: string) {
    if (!invoice || !pendingAction) return;

    setActionLoading(true);
    setActionError(null);
    try {
      const updated =
        pendingAction === "cancel"
          ? await cancelAdminInvoice(invoice.ulid, notes)
          : await waiveAdminInvoice(invoice.ulid, notes);
      setInvoice(updated);
      notify.success(pendingAction === "cancel" ? "Invoice cancelled" : "Invoice waived", {
        itemName: updated.invoice_code,
      });
      setPendingAction(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  if (notFound) {
    return (
      <EmptyState
        icon={Inbox}
        title="Invoice not found"
        description="This invoice may have been removed or the link is invalid."
        action={
          <Link href="/admin/billings">
            <Button variant="outline">Back to billings</Button>
          </Link>
        }
      />
    );
  }

  if (!loading && (error || !invoice)) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Invoice" description="Could not load this invoice." />
        <p className="text-sm text-destructive" role="alert">
          {error ?? "Unknown error"}
        </p>
        <Link href="/admin/billings">
          <Button variant="outline">Back to billings</Button>
        </Link>
      </div>
    );
  }

  const open = invoice ? isInvoiceOpen(invoice.status) : false;
  const hasPayments = (invoice?.payments?.length ?? 0) > 0;

  return (
    <SkeletonReveal loading={loading} skeleton={<SkeletonLoader variant="detail" layout="page" />}>
      {invoice ? (
        <div className="space-y-6">
          <AdminPageHeader
            title={invoice.invoice_code}
            description="Invoice details, payments, and actions."
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/admin/billings">
                  <Button variant="outline">Back to list</Button>
                </Link>
                {open && canManageInvoice && !hasPayments ? (
                  <Button variant="destructive" className="gap-2" onClick={() => setPendingAction("cancel")}>
                    <Ban className="size-4" />
                    Cancel
                  </Button>
                ) : null}
                {open && canManageInvoice && !(invoice.type === "initial" && !invoice.period_starts) ? (
                  <Button variant="outline" className="gap-2" onClick={() => setPendingAction("waive")}>
                    <BadgeCheck className="size-4" />
                    Waive
                  </Button>
                ) : null}
                {open && canRecordPayment ? (
                  <Button className="gap-2" onClick={() => setPaymentOpen(true)}>
                    <Wallet className="size-4" />
                    Record payment
                  </Button>
                ) : null}
              </div>
            }
          />

          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Invoice</CardTitle>
              </CardHeader>
              <CardContent>
                <DetailGrid>
                  <DetailItem label="Status">
                    <StatusBadge status={formatInvoiceStatus(invoice.status)} />
                  </DetailItem>
                  <DetailItem label="Type">{formatInvoiceType(invoice.type)}</DetailItem>
                  <DetailItem label="Plan">{invoice.plan?.name ?? "—"}</DetailItem>
                  <DetailItem label="Frequency">{formatSubscriptionBillingCycle(invoice.billing_cycle)}</DetailItem>
                  <DetailItem label="Period start">{formatDate(invoice.period_starts)}</DetailItem>
                  <DetailItem label="Period end">
                    {invoice.period_ends ? formatDate(invoice.period_ends) : Number(invoice.total) > 0 ? "Unconfirmed" : "No expiry"}
                  </DetailItem>
                  <DetailItem label="Issued">{formatDateTime(invoice.issued_at)}</DetailItem>
                  <DetailItem label="Due">{formatDate(invoice.due_at)}</DetailItem>
                  <DetailItem label="Paid at">{invoice.paid_at ? formatDateTime(invoice.paid_at) : "—"}</DetailItem>
                  <DetailItem label="Cancelled at">
                    {invoice.cancelled_at ? formatDateTime(invoice.cancelled_at) : "—"}
                  </DetailItem>
                  {invoice.type === "renewal" && (
                    <DetailItem label="Recurring charge">{formatPlanMoney(invoice.recurring)}</DetailItem>
                  )}
                  {invoice.adjustments?.map((line, index) => (
                    <DetailItem key={index} label={`Upgrade · ${formatDate(line.effective_on)}`}>
                      {formatPlanMoney(line.from_amount)} → {formatPlanMoney(line.to_amount)} (+{formatPlanMoney(line.amount)})
                    </DetailItem>
                  ))}
                  <DetailItem label="Subtotal">{formatPlanMoney(invoice.subtotal)}</DetailItem>
                  <DetailItem label="Discount">{formatPlanMoney(invoice.discount)}</DetailItem>
                  <DetailItem label="Tax">{formatPlanMoney(invoice.tax)}</DetailItem>
                  <DetailItem label="Total">
                    <span className="font-semibold">{formatPlanMoney(invoice.total)}</span>
                  </DetailItem>
                  <DetailItem label="Amount paid">{formatPlanMoney(invoice.amount_paid)}</DetailItem>
                  <DetailItem label="Balance">
                    <span className="font-semibold">{formatPlanMoney(invoice.balance)}</span>
                  </DetailItem>
                </DetailGrid>
                {invoice.notes ? (
                  <div className="mt-6 space-y-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</p>
                    <p className="whitespace-pre-line text-sm">{invoice.notes}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Customer</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {invoice.user ? (
                    <div className="flex items-center gap-3">
                      <Avatar className="size-10 rounded-lg">
                        <AvatarFallback className="rounded-lg text-sm">{getInitials(invoice.user.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{invoice.user.name}</p>
                        <p className="truncate text-sm text-muted-foreground">{invoice.user.email}</p>
                        <code className="text-xs text-muted-foreground">{invoice.user.user_code}</code>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No user linked.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Subscription</CardTitle>
                </CardHeader>
                <CardContent>
                  {invoice.subscription ? (
                    <DetailGrid>
                      <DetailItem label="Code">
                        {canViewSubscription ? (
                          <Link
                            href={`/admin/subscriptions/${invoice.subscription.ulid}`}
                            className="font-mono text-xs text-primary underline-offset-4 hover:underline"
                          >
                            {invoice.subscription.subscription_code}
                          </Link>
                        ) : (
                          <code className="text-xs">{invoice.subscription.subscription_code}</code>
                        )}
                      </DetailItem>
                      <DetailItem label="Status">
                        <StatusBadge status={subscriptionStatusBadgeLabel(invoice.subscription.status)} />
                      </DetailItem>
                    </DetailGrid>
                  ) : (
                    <p className="text-sm text-muted-foreground">No subscription linked.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payments</CardTitle>
            </CardHeader>
            <CardContent>
              {hasPayments ? (
                <div className="rounded-xl border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Transaction no.</TableHead>
                        <TableHead>Paid at</TableHead>
                        <TableHead>Recorded by</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoice.payments?.map((payment) => (
                        <TableRow key={payment.ulid}>
                          <TableCell>
                            <code className="text-xs">{payment.payment_code}</code>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{formatPlanMoney(payment.amount)}</TableCell>
                          <TableCell>{formatPaymentMethod(payment.method)}</TableCell>
                          <TableCell className="text-muted-foreground">{payment.transaction_no ?? "—"}</TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {formatDate(payment.paid_at)}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{payment.recorded_by?.name ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
              )}
            </CardContent>
          </Card>

          <RecordPaymentDialog
            invoice={invoice}
            open={paymentOpen}
            onOpenChange={setPaymentOpen}
            onRecorded={() => {
              notify.success("Payment recorded", { itemName: invoice.invoice_code });
              loadInvoice();
            }}
          />

          <InvoiceActionDialog
            open={pendingAction !== null}
            onOpenChange={(next) => {
              if (!next) {
                setPendingAction(null);
                setActionError(null);
              }
            }}
            title={pendingAction === "cancel" ? "Cancel invoice" : "Waive invoice"}
            description={
              pendingAction === "cancel"
                ? "The invoice will be closed without payment. A pending initial subscription will also be cancelled. Renewal adjustments stay linked and require staff review."
                : invoice.type === "renewal"
                  ? "Waiving closes this invoice without extending paid access."
                  : "The remaining balance will be forgiven and the invoice closed."
            }
            confirmLabel={pendingAction === "cancel" ? "Cancel invoice" : "Waive invoice"}
            destructive={pendingAction === "cancel"}
            isLoading={actionLoading}
            error={actionError}
            onConfirm={handleAction}
          />
        </div>
      ) : null}
    </SkeletonReveal>
  );
}

function DetailGrid({ children }: { children: ReactNode }) {
  return <dl className="grid gap-4 sm:grid-cols-2">{children}</dl>;
}

function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  );
}
