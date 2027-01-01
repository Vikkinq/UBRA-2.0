"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Inbox } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { AppPagination } from "@/components/AppPagination";
import { AppToolbar } from "@/components/AppToolbar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage } from "@/components/Toast";
import { fetchAdminPayments } from "@/lib/api/admin-billing";
import { formatPaymentMethod, paymentMethodOptions } from "@/lib/billing-format";
import { formatBillingDate as formatDate } from "@/lib/subscription-period";
import { getInitials } from "@/lib/format";
import { hasPermission } from "@/lib/has-permission";
import { formatPlanMoney } from "@/lib/plan-format";
import { useUser } from "@/lib/session";
import type { AdminPayment, PaymentMethodValue } from "@/lib/types/admin-billing";
import type { PaginationMeta } from "@/lib/types/job-applications";

const emptyFilters = { method: "" };

const filterFields = [
  {
    type: "select" as const,
    key: "method",
    label: "Method",
    placeholder: "Any method",
    options: paymentMethodOptions,
  },
];

export default function AdminPaymentsPage() {
  const actor = useUser();
  const [rows, setRows] = useState<AdminPayment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchAdminPayments({
        page,
        perPage: 15,
        search: debouncedSearch || undefined,
        method: (appliedFilters.method || undefined) as PaymentMethodValue | undefined,
      });
      setRows(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, appliedFilters]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const canViewInvoices = hasPermission(actor, "view.billings");

  return (
    <div>
      <AdminPageHeader title="Payments" description="Monitor payment transactions and reconciliation." />

      <AppToolbar
        className="mb-4"
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search payment code, invoice, transaction no., or user…"
        filterFields={filterFields}
        filterAppliedValues={appliedFilters}
        onFilterApply={(values) => {
          setAppliedFilters(values);
          setPage(1);
        }}
        onFilterClear={() => {
          setAppliedFilters(emptyFilters);
          setPage(1);
        }}
        recordCount={meta?.total ?? null}
        recordCountNoun="payment"
        recordCountLoading={loading}
      />

      {error ? (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <SkeletonReveal
        loading={loading}
        skeleton={<SkeletonLoader variant="table" layout="content" tableColumns={8} />}
      >
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>User</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Transaction no.</TableHead>
                <TableHead>Paid at</TableHead>
                <TableHead>Recorded by</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <Inbox className="size-8 opacity-50" />
                      <p className="text-sm">No payments found.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.ulid}>
                    <TableCell>
                      <code className="text-xs text-muted-foreground">{row.payment_code}</code>
                    </TableCell>
                    <TableCell>
                      {row.invoice && canViewInvoices ? (
                        <Link
                          href={`/admin/billings/${row.invoice.ulid}`}
                          className="font-mono text-xs text-primary underline-offset-4 hover:underline"
                        >
                          {row.invoice.invoice_code}
                        </Link>
                      ) : (
                        <code className="text-xs text-muted-foreground">{row.invoice?.invoice_code ?? "—"}</code>
                      )}
                    </TableCell>
                    <TableCell>
                      <UserCell payment={row} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatPlanMoney(row.amount)}</TableCell>
                    <TableCell>{formatPaymentMethod(row.method)}</TableCell>
                    <TableCell className="text-muted-foreground">{row.transaction_no ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(row.paid_at)}</TableCell>
                    <TableCell className="text-muted-foreground">{row.recorded_by?.name ?? "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <AppPagination meta={meta} onPageChange={setPage} noun="payment" loading={false} />
        </div>
      </SkeletonReveal>
    </div>
  );
}

function UserCell({ payment }: { payment: AdminPayment }) {
  const user = payment.user;

  if (!user) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-9 rounded-lg">
        <AvatarFallback className="rounded-lg text-xs">{getInitials(user.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate font-medium text-foreground">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
      </div>
    </div>
  );
}
