"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Inbox, Pencil, Plus, Trash2 } from "lucide-react";

import { MasterdataFormModal } from "@/components/admin/masterdata/MasterdataFormModal";
import { AppPagination } from "@/components/AppPagination";
import { AppToolbar } from "@/components/AppToolbar";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import {
  deleteMasterdataRecord,
  fetchIndustryOptions,
  fetchMasterdataList,
} from "@/lib/api/admin-masterdata";
import { hasPermission } from "@/lib/has-permission";
import type { AuthUser } from "@/lib/auth";
import { getMasterdataTabConfig, type MasterdataTabId, type MasterdataColumn } from "@/lib/masterdata-tabs";
import type {
  CompanyMasterdataRecord,
  KeyedMasterdataRecord,
  MasterdataRecord,
} from "@/lib/types/admin-masterdata";
import type { PaginationMeta } from "@/lib/types/job-applications";

type MasterdataTableProps = {
  type: MasterdataTabId;
};

const emptyFilters: Record<string, string> = {};

export function MasterdataTable({ type }: MasterdataTableProps) {
  const config = getMasterdataTabConfig(type);

  const [actor, setActor] = useState<AuthUser | null>(null);
  const [rows, setRows] = useState<MasterdataRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, string>>(emptyFilters);
  const [industryFilterOptions, setIndustryFilterOptions] = useState<{ label: string; value: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingRecord, setEditingRecord] = useState<MasterdataRecord | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MasterdataRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api.get<AuthUser>("/user").then(({ data }) => setActor(data)).catch(() => setActor(null));
  }, []);

  useEffect(() => {
    if (type !== "companies") return;
    fetchIndustryOptions()
      .then((options) =>
        setIndustryFilterOptions(options.map((option) => ({ label: option.name, value: String(option.id) }))),
      )
      .catch(() => setIndustryFilterOptions([]));
  }, [type]);

  const filterFields = useMemo(() => {
    if (type !== "companies") {
      return config.filterFields;
    }

    return config.filterFields.map((field) =>
      field.type === "select" && field.key === "industry_id"
        ? { ...field, options: industryFilterOptions }
        : field,
    );
  }, [config.filterFields, industryFilterOptions, type]);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetchMasterdataList(type, {
        page,
        perPage: 15,
        search: debouncedSearch || undefined,
        status: (appliedFilters.status as "active" | "inactive" | undefined) || undefined,
        industry_id: appliedFilters.industry_id ? Number(appliedFilters.industry_id) : undefined,
      });
      setRows(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [type, page, debouncedSearch, appliedFilters, refreshKey]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const canCreate = hasPermission(actor, "create.masterdata");
  const canUpdate = hasPermission(actor, "update.masterdata");
  const canDelete = hasPermission(actor, "delete.masterdata");

  function openCreate() {
    setFormMode("create");
    setEditingRecord(null);
    setFormOpen(true);
  }

  function openEdit(record: MasterdataRecord) {
    setFormMode("edit");
    setEditingRecord(record);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      await deleteMasterdataRecord(type, deleteTarget.id);
      notify.delete(titleCaseNoun(config.noun), recordLabel(deleteTarget));
      setDeleteOpen(false);
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (err) {
      const message = getApiErrorMessage(err);
      setDeleteError(message);
      notify.error(message);
    } finally {
      setDeleteLoading(false);
    }
  }

  const actionColumnCount = canUpdate || canDelete ? 1 : 0;
  const columnCount = config.columns.length + actionColumnCount;

  return (
    <div className="min-w-0 flex-1 space-y-4">
      <AppToolbar
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder={config.searchPlaceholder}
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
        recordCountNoun={config.noun}
        recordCountLoading={loading}
        actions={
          canCreate ? (
            <Button type="button" className="gap-2" onClick={openCreate}>
              <Plus className="size-4" />
              Add {titleCaseNoun(config.noun)}
            </Button>
          ) : undefined
        }
      />

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              {config.columns.map((column) => (
                <TableHead key={column.key}>{column.label}</TableHead>
              ))}
              {canUpdate || canDelete ? <TableHead className="text-right">Actions</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columnCount} className="h-32 text-center text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount} className="h-32">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Inbox className="size-8 opacity-50" />
                    <p className="text-sm">No records found.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {config.columns.map((column) => (
                    <TableCell key={column.key}>{renderCell(column, row, type)}</TableCell>
                  ))}
                  {canUpdate || canDelete ? (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {canUpdate ? (
                          <Button type="button" size="icon-sm" variant="ghost" onClick={() => openEdit(row)}>
                            <Pencil className="size-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                        ) : null}
                        {canDelete ? (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              setDeleteTarget(row);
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
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <AppPagination meta={meta} onPageChange={setPage} noun={config.noun} loading={loading} />
      </div>

      <MasterdataFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        tab={type}
        config={config}
        mode={formMode}
        record={editingRecord}
        onSaved={() => setRefreshKey((value) => value + 1)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        type="delete"
        entity={config.noun}
        itemName={deleteTarget ? recordLabel(deleteTarget) : undefined}
        description="This cannot be undone. In-use records should be deactivated instead."
        onConfirm={handleDelete}
        isLoading={deleteLoading}
        error={deleteError}
        confirmLabel={`Delete ${config.noun}`}
      />
    </div>
  );
}

function renderCell(column: MasterdataColumn, row: MasterdataRecord, type: MasterdataTabId) {
  if (type === "companies") {
    const company = row as CompanyMasterdataRecord;

    if (column.kind === "industry") {
      return <span className="text-muted-foreground">{company.industry?.name ?? "—"}</span>;
    }

    if (column.kind === "url") {
      if (!company.website) {
        return <span className="text-muted-foreground">—</span>;
      }

      return (
        <a
          href={company.website}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          {company.website.replace(/^https?:\/\//, "")}
        </a>
      );
    }

    return <span className="font-medium text-foreground">{company.name}</span>;
  }

  const keyed = row as KeyedMasterdataRecord;

  if (column.kind === "status") {
    return <StatusBadge status={keyed.is_active ? "Active" : "Inactive"} />;
  }

  if (column.kind === "key") {
    return <code className="text-xs text-muted-foreground">{keyed.key}</code>;
  }

  if (column.kind === "number") {
    return <span className="tabular-nums text-muted-foreground">{keyed.sort_order}</span>;
  }

  return keyed.name;
}

function recordLabel(record: MasterdataRecord) {
  return record.name;
}

function titleCaseNoun(noun: string) {
  return noun.charAt(0).toUpperCase() + noun.slice(1);
}