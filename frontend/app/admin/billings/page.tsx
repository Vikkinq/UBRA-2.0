"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Inbox, Wallet } from "lucide-react";

import { RecordPaymentDialog } from "@/components/admin/billings/RecordPaymentDialog";
import { hasPermission } from "@/lib/has-permission";
import { useUser } from "@/lib/session";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { AppPagination } from "@/components/AppPagination";
import { AppToolbar } from "@/components/AppToolbar";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage, notify } from "@/components/Toast";
import { fetchAdminInvoices } from "@/lib/api/admin-billing";
import { isInvoiceOpen, formatInvoiceStatus, formatInvoiceType, invoiceStatusLabels, invoiceTypeLabels } from "@/lib/billing-format";
import { formatBillingDate as formatDate } from "@/lib/subscription-period";
import { getInitials } from "@/lib/format";
import { formatPlanMoney } from "@/lib/plan-format";
import type { AdminInvoice, InvoiceStatusValue, InvoiceTypeValue } from "@/lib/types/admin-billing";
import type { PaginationMeta } from "@/lib/types/job-applications";

const emptyFilters = { status: "", type: "" };

const statusFilterOptions = (Object.keys(invoiceStatusLabels) as InvoiceStatusValue[]).map((value) => ({
  label: invoiceStatusLabels[value],
  value,
}));

const typeFilterOptions = (Object.keys(invoiceTypeLabels) as InvoiceTypeValue[]).map((value) => ({
  label: invoiceTypeLabels[value],
  value,
}));

const filterFields = [
  {
    type: "select" as const,
    key: "status",
    label: "Status",
    placeholder: "Any status",
    options: statusFilterOptions,
  },
  {
    type: "select" as const,
    key: "type",
    label: "Type",
    placeholder: "Any type",
    options: typeFilterOptions,
  },
];

export default function AdminBillingsPage() {
  const canRecord = hasPermission(useUser(), "create.payments");
  const [paymentInvoice, setPaymentInvoice] = useState<AdminInvoice | null>(null);
  const [rows, setRows] = useState<AdminInvoice[]>([]);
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
      const response = await fetchAdminInvoices({
        page,
        perPage: 15,
        search: debouncedSearch || undefined,
        status: (appliedFilters.status || undefined) as InvoiceStatusValue | undefined,
        type: (appliedFilters.type || undefined) as InvoiceTypeValue | undefined,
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

  return (
    <div>
      <AdminPageHeader title="Billings" description="Review invoices and billing history." />

      <AppToolbar
        className="mb-4"
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search invoice code, user name, or email…"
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
        recordCountNoun="invoice"
        recordCountLoading={loading}
      />

      {error ? (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <SkeletonReveal
        loading={loading}
        skeleton={<SkeletonLoader variant="table" layout="content" tableColumns={10} />}
      >
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="h-32">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <Inbox className="size-8 opacity-50" />
                      <p className="text-sm">No invoices found.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.ulid}>
                    <TableCell>
                      <Link
                        href={`/admin/billings/${row.ulid}`}
                        className="font-mono text-xs text-primary underline-offset-4 hover:underline"
                      >
                        {row.invoice_code}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <UserCell invoice={row} />
                    </TableCell>
                    <TableCell className="font-medium">{row.plan?.name ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{formatInvoiceType(row.type)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatPlanMoney(row.total)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {formatPlanMoney(row.amount_paid)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatPlanMoney(row.balance)}</TableCell>
                    <TableCell>
                      <StatusBadge status={formatInvoiceStatus(row.status)} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(row.due_at)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        {canRecord && isInvoiceOpen(row.status) && Number(row.balance) > 0 && (
                          <Button size="sm" variant="outline" onClick={() => setPaymentInvoice(row)}>
                            <Wallet className="size-4" /> Record Payment
                          </Button>
                        )}
                        <Link href={`/admin/billings/${row.ulid}`}>
                          <Button type="button" size="icon-sm" variant="ghost" title="View invoice">
                            <Eye className="size-4" />
                            <span className="sr-only">View</span>
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <AppPagination meta={meta} onPageChange={setPage} noun="invoice" loading={false} />
        </div>
      </SkeletonReveal>
      {paymentInvoice && (
        <RecordPaymentDialog
          invoice={paymentInvoice}
          open
          onOpenChange={(open) => { if (!open) setPaymentInvoice(null); }}
          onRecorded={() => {
            notify.success("Payment recorded", { itemName: paymentInvoice.invoice_code });
            void loadRows();
          }}
        />
      )}
    </div>
  );
}

function UserCell({ invoice }: { invoice: AdminInvoice }) {
  const user = invoice.user;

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
