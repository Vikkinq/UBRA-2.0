"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Inbox, Pencil } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { AppPagination } from "@/components/AppPagination";
import { AppToolbar } from "@/components/AppToolbar";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchAdminSubscriptions } from "@/lib/api/admin-subscriptions";
import { getApiErrorMessage } from "@/components/Toast";
import { hasPermission } from "@/lib/has-permission";
import { useUser } from "@/lib/session";
import { formatBillingDate as formatDate } from "@/lib/subscription-period";
import { getInitials } from "@/lib/format";
import {
  formatSubscriptionAmount,
  formatSubscriptionBillingCycle,
  subscriptionStatusBadgeLabel,
} from "@/lib/subscription-format";
import type { AdminSubscription } from "@/lib/types/admin-subscriptions";
import type { AdminSubscriptionsListMeta } from "@/lib/types/admin-subscriptions";

const emptyFilters = { status: "", planId: "", billingCycle: "" };

const statusFilterOptions = [
  { label: "Pending", value: "pending" },
  { label: "Active", value: "active" },
  { label: "Expired", value: "expired" },
  { label: "Suspended", value: "suspended" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Closed", value: "closed" },
];

export default function AdminSubscriptionsPage() {
  const actor = useUser();
  const [rows, setRows] = useState<AdminSubscription[]>([]);
  const [meta, setMeta] = useState<AdminSubscriptionsListMeta | null>(null);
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
      const response = await fetchAdminSubscriptions({
        page,
        perPage: 15,
        search: debouncedSearch || undefined,
        status: (appliedFilters.status || undefined) as AdminSubscription["status"] | undefined,
        planId: appliedFilters.planId ? Number(appliedFilters.planId) : undefined,
        billingCycle: (appliedFilters.billingCycle || undefined) as "monthly" | "yearly" | undefined,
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

  const filterFields = useMemo(() => {
    const planOptions =
      meta?.filterPlans.map((plan) => ({ label: plan.name, value: String(plan.id) })) ?? [];

    return [
      {
        type: "select" as const,
        key: "status",
        label: "Status",
        placeholder: "Any status",
        options: statusFilterOptions,
      },
      {
        type: "select" as const,
        key: "planId",
        label: "Plan",
        placeholder: "Any plan",
        options: planOptions,
      },
      {
        type: "select" as const,
        key: "billingCycle",
        label: "Frequency",
        placeholder: "Any frequency",
        options: [
          { label: "Monthly", value: "monthly" },
          { label: "Annual", value: "yearly" },
        ],
      },
    ];
  }, [meta?.filterPlans]);

  const canView = hasPermission(actor, "view.subscriptions");
  const canUpdateUser = hasPermission(actor, "update.users");
  const showActions = canView || canUpdateUser;

  return (
    <div>
      <AdminPageHeader
        title="Subscriptions"
        description="Track active and past customer subscriptions."
      />

      <AppToolbar
        className="mb-4"
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search code, user name, or email…"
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
        recordCountNoun="subscription"
        recordCountLoading={loading}
      />

      {error ? (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <SkeletonReveal
        loading={loading}
        skeleton={
          <SkeletonLoader
            variant="table"
            layout="content"
            tableColumns={showActions ? 9 : 8}
          />
        }
      >
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Period start</TableHead>
                <TableHead>Period end</TableHead>
                <TableHead>Status</TableHead>
                {showActions ? <TableHead className="text-right">Actions</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={showActions ? 9 : 8} className="h-32">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Inbox className="size-8 opacity-50" />
                    <p className="text-sm">No subscriptions found.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.ulid}>
                  <TableCell>
                    {canView ? (
                      <Link
                        href={`/admin/subscriptions/${row.ulid}`}
                        className="font-mono text-xs text-primary underline-offset-4 hover:underline"
                      >
                        {row.subscription_code}
                      </Link>
                    ) : (
                      <code className="text-xs text-muted-foreground">{row.subscription_code}</code>
                    )}
                  </TableCell>
                  <TableCell>
                    <UserCell subscription={row} />
                  </TableCell>
                  <TableCell className="font-medium">{row.plan?.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatSubscriptionBillingCycle(row.billing_cycle)}
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">
                    {formatSubscriptionAmount(row.amount)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(row.period_starts)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {row.period_ends ? formatDate(row.period_ends) : Number(row.amount) > 0 ? "Unconfirmed" : "No expiry"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={subscriptionStatusBadgeLabel(row.status)} />
                  </TableCell>
                  {showActions ? (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {canView ? (
                          <Link href={`/admin/subscriptions/${row.ulid}`}>
                            <Button type="button" size="icon-sm" variant="ghost" title="View subscription">
                              <Eye className="size-4" />
                              <span className="sr-only">View</span>
                            </Button>
                          </Link>
                        ) : null}
                        {canUpdateUser && row.user ? (
                          <Link href={`/admin/users/${row.user.ulid}/edit`}>
                            <Button type="button" size="icon-sm" variant="ghost" title="Edit user subscription">
                              <Pencil className="size-4" />
                              <span className="sr-only">Edit user</span>
                            </Button>
                          </Link>
                        ) : null}
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
            </TableBody>
          </Table>
          <AppPagination meta={meta} onPageChange={setPage} noun="subscription" loading={false} />
        </div>
      </SkeletonReveal>
    </div>
  );
}

function UserCell({ subscription }: { subscription: AdminSubscription }) {
  const user = subscription.user;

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
