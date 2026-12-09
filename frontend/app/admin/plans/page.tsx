"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Plus } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { PlanCard } from "@/components/admin/plans/PlanCard";
import { AppToolbar } from "@/components/AppToolbar";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDestructiveModal } from "@/components/modals/ConfirmDestructiveModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { deleteAdminPlan, fetchAdminPlans, restoreAdminPlan } from "@/lib/api/admin-plans";
import { hasPermission } from "@/lib/has-permission";
import { useUser } from "@/lib/session";
import type { AdminPlan } from "@/lib/types/admin-plans";

const emptyFilters = { status: "", visibility: "" };

export default function AdminPlansPage() {
  const actor = useUser();
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [trashedOnly, setTrashedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminPlan | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchAdminPlans({
        search: debouncedSearch || undefined,
        status: trashedOnly ? undefined : (appliedFilters.status as "active" | "inactive" | undefined) || undefined,
        visibility:
          trashedOnly ? undefined : (appliedFilters.visibility as "public" | "hidden" | undefined) || undefined,
        trashed: trashedOnly ? "only" : "",
      });
      setPlans(response.data);
      setTotal(response.meta.total);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, appliedFilters, trashedOnly, refreshKey]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const filterFields = [
    {
      type: "select" as const,
      key: "status",
      label: "Status",
      placeholder: "Any status",
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
    {
      type: "select" as const,
      key: "visibility",
      label: "Visibility",
      placeholder: "Any visibility",
      options: [
        { label: "Public", value: "public" },
        { label: "Hidden", value: "hidden" },
      ],
    },
  ];

  const canCreate = hasPermission(actor, "create.plans");
  const canUpdate = hasPermission(actor, "update.plans");
  const canDelete = hasPermission(actor, "delete.plans");

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteAdminPlan(deleteTarget.ulid);
      notify.delete("Plan", deleteTarget.name);
      setDeleteOpen(false);
      setDeleteTarget(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  }

  async function handleRestore(plan: AdminPlan) {
    try {
      await restoreAdminPlan(plan.ulid);
      notify.success(`Restored ${plan.name}`);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notify.error(getApiErrorMessage(err));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Plans"
        description="Configure subscription tiers, pricing, and included features."
        actions={
          canCreate ? (
            <Link href="/admin/plans/create">
              <Button className="gap-2">
                <Plus className="size-4" />
                New plan
              </Button>
            </Link>
          ) : undefined
        }
      />

      <AppToolbar
        className="mb-4"
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search name or code…"
        extras={
          <div className="flex rounded-lg border border-border bg-background p-0.5">
            <Button
              type="button"
              size="sm"
              variant={trashedOnly ? "ghost" : "secondary"}
              onClick={() => setTrashedOnly(false)}
            >
              Active
            </Button>
            <Button
              type="button"
              size="sm"
              variant={trashedOnly ? "secondary" : "ghost"}
              onClick={() => setTrashedOnly(true)}
            >
              Trashed
            </Button>
          </div>
        }
        filterFields={trashedOnly ? undefined : filterFields}
        filterAppliedValues={appliedFilters}
        onFilterApply={(values) =>
          setAppliedFilters({ status: values.status ?? "", visibility: values.visibility ?? "" })
        }
        onFilterClear={() => setAppliedFilters(emptyFilters)}
        recordCount={total}
        recordCountNoun="plan"
        recordCountLoading={loading}
      />

      {error ? (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <SkeletonReveal
        loading={loading}
        skeleton={<SkeletonLoader variant="cards" layout="content" />}
      >
        {plans.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title={trashedOnly ? "No trashed plans" : "No plans yet"}
            description={
              trashedOnly
                ? "Deleted plans will appear here."
                : "Create your first plan or run the plan seeder."
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard
                key={plan.ulid}
                plan={plan}
                trashed={trashedOnly}
                canUpdate={canUpdate}
                canDelete={canDelete}
                onDelete={() => {
                  setDeleteTarget(plan);
                  setDeleteError(null);
                  setDeleteOpen(true);
                }}
                onRestore={() => handleRestore(plan)}
              />
            ))}
          </div>
        )}
      </SkeletonReveal>

      <ConfirmDestructiveModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete plan"
        itemName={deleteTarget?.name}
        description="The plan will be soft-deleted and can be restored later."
        onConfirm={handleDelete}
        isLoading={deleteLoading}
        error={deleteError}
        confirmLabel="Delete plan"
        loadingLabel="Deleting..."
      />
    </div>
  );
}