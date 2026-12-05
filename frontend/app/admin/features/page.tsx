"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Inbox, Pencil, Plus, Trash2 } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AppPagination } from "@/components/AppPagination";
import { AppToolbar } from "@/components/AppToolbar";
import { ConfirmDestructiveModal } from "@/components/modals/ConfirmDestructiveModal";
import { StatusBadge } from "@/components/StatusBadge";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { deleteAdminFeature, fetchAdminFeatures } from "@/lib/api/admin-features";
import { formatPlanMoney } from "@/lib/plan-format";
import { hasPermission } from "@/lib/has-permission";
import type { AuthUser } from "@/lib/auth";
import type { AdminFeature } from "@/lib/types/admin-features";
import type { PaginationMeta } from "@/lib/types/job-applications";

const emptyFilters = { type: "", quantifiable: "", status: "" };

function typeLabel(type: AdminFeature["type"]) {
  return type === "recurring" ? "Recurring" : "Non-recurring";
}

export default function AdminFeaturesPage() {
  const [actor, setActor] = useState<AuthUser | null>(null);
  const [features, setFeatures] = useState<AdminFeature[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminFeature | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api.get<AuthUser>("/user").then(({ data }) => setActor(data)).catch(() => setActor(null));
  }, []);

  const loadFeatures = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchAdminFeatures({
        page,
        perPage: 15,
        search: debouncedSearch || undefined,
        type: appliedFilters.type || undefined,
        quantifiable: (appliedFilters.quantifiable as "yes" | "no" | undefined) || undefined,
        status: (appliedFilters.status as "active" | "inactive" | undefined) || undefined,
      });
      setFeatures(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, appliedFilters, refreshKey]);

  useEffect(() => {
    loadFeatures();
  }, [loadFeatures]);

  const filterFields = [
    {
      type: "select" as const,
      key: "type",
      label: "Type",
      placeholder: "Any type",
      options: [
        { label: "Recurring", value: "recurring" },
        { label: "Non-recurring", value: "non_recurring" },
      ],
    },
    {
      type: "select" as const,
      key: "quantifiable",
      label: "Quantifiable",
      placeholder: "Any",
      options: [
        { label: "Yes", value: "yes" },
        { label: "No", value: "no" },
      ],
    },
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
  ];

  const canCreate = hasPermission(actor, "create.features");
  const canUpdate = hasPermission(actor, "update.features");
  const canDelete = hasPermission(actor, "delete.features");

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteAdminFeature(deleteTarget.id);
      notify.delete("Feature", deleteTarget.name);
      setDeleteOpen(false);
      setDeleteTarget(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Features"
        description="Catalog capabilities that plans can include or limit."
        actions={
          canCreate ? (
            <Link href="/admin/features/create">
              <Button className="gap-2">
                <Plus className="size-4" />
                Create feature
              </Button>
            </Link>
          ) : undefined
        }
      />

      <AppToolbar
        className="mb-4"
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search key or name…"
        filterFields={filterFields}
        filterAppliedValues={appliedFilters}
        onFilterApply={(values) => {
          setAppliedFilters({
            type: values.type ?? "",
            quantifiable: values.quantifiable ?? "",
            status: values.status ?? "",
          });
          setPage(1);
        }}
        onFilterClear={() => {
          setAppliedFilters(emptyFilters);
          setPage(1);
        }}
        recordCount={meta?.total ?? null}
        recordCountNoun="feature"
        recordCountLoading={loading}
      />

      {error ? (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Key</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Group</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Quantifiable</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                  Loading features…
                </TableCell>
              </TableRow>
            ) : features.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Inbox className="size-8 opacity-50" />
                    <p className="text-sm">No features found.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              features.map((feature) => (
                <TableRow key={feature.id}>
                  <TableCell className="font-mono text-xs">{feature.key}</TableCell>
                  <TableCell className="font-medium">{feature.name}</TableCell>
                  <TableCell className="text-muted-foreground">{feature.group ?? "—"}</TableCell>
                  <TableCell>{typeLabel(feature.type)}</TableCell>
                  <TableCell>{feature.is_quantifiable ? "Yes" : "No"}</TableCell>
                  <TableCell>{feature.price ? formatPlanMoney(feature.price) : "—"}</TableCell>
                  <TableCell>
                    <StatusBadge status={feature.is_active ? "Active" : "Inactive"} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {canUpdate ? (
                        <Link href={`/admin/features/${feature.id}/edit`}>
                          <Button type="button" size="icon-sm" variant="ghost">
                            <Pencil className="size-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                        </Link>
                      ) : null}
                      {canDelete ? (
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          title={
                            feature.plans_count > 0
                              ? "Detach from plans before deleting"
                              : "Delete feature"
                          }
                          disabled={feature.plans_count > 0}
                          onClick={() => {
                            setDeleteTarget(feature);
                            setDeleteError(null);
                            setDeleteOpen(true);
                          }}
                        >
                          <Trash2 className="size-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <AppPagination meta={meta} onPageChange={setPage} noun="feature" loading={loading} />
      </div>

      <ConfirmDestructiveModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete feature"
        itemName={deleteTarget?.name}
        description="This removes the feature from the catalog permanently."
        onConfirm={handleDelete}
        isLoading={deleteLoading}
        error={deleteError}
        confirmLabel="Delete feature"
        loadingLabel="Deleting..."
      />
    </div>
  );
}