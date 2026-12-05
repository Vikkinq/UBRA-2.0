"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Inbox, Pencil, Plus, Shield, Trash2 } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AppPagination } from "@/components/AppPagination";
import { AppToolbar } from "@/components/AppToolbar";
import { ConfirmDestructiveModal } from "@/components/modals/ConfirmDestructiveModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { deleteAdminRole, fetchAdminRoles } from "@/lib/api/admin-roles";
import { formatAdminRole } from "@/lib/admin-user-format";
import { hasPermission } from "@/lib/has-permission";
import type { AuthUser } from "@/lib/auth";
import type { AdminRole } from "@/lib/types/admin-roles";
import type { PaginationMeta } from "@/lib/types/job-applications";
import { cn } from "@/lib/utils";

export default function AdminRolesPage() {
  const [actor, setActor] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminRole | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api.get<AuthUser>("/user").then(({ data }) => setActor(data)).catch(() => setActor(null));
  }, []);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchAdminRoles({
        page,
        perPage: 15,
        search: debouncedSearch || undefined,
      });
      setRoles(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, refreshKey]);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      await deleteAdminRole(deleteTarget.id);
      notify.delete("Role", formatAdminRole(deleteTarget.name));
      setDeleteOpen(false);
      setDeleteTarget(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  }

  const canCreate = hasPermission(actor, "create.roles");
  const canUpdate = hasPermission(actor, "update.roles");
  const canDelete = hasPermission(actor, "delete.roles");

  return (
    <div>
      <AdminPageHeader
        title="Roles & Permissions"
        description="Define staff roles and control access to admin modules."
        actions={
          canCreate ? (
            <Link href="/admin/roles/create">
              <Button className="gap-2">
                <Plus className="size-4" />
                Create role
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
        searchPlaceholder="Search roles…"
        recordCount={meta?.total ?? null}
        recordCountNoun="role"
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
              <TableHead>Role</TableHead>
              <TableHead>Permissions</TableHead>
              <TableHead>Users</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                  Loading roles…
                </TableCell>
              </TableRow>
            ) : roles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Inbox className="size-8 opacity-50" />
                    <p className="text-sm">No roles found.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
                        <Shield className="size-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{formatAdminRole(role.name)}</p>
                        <p className="text-xs text-muted-foreground">{role.name}</p>
                      </div>
                      {role.isSystem ? (
                        <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          System
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {role.permissionsLocked ? (
                      <span>All permissions</span>
                    ) : (
                      <span>{role.permissions.length.toLocaleString()} assigned</span>
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">
                    {role.usersCount.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {canUpdate ? (
                        <Link href={`/admin/roles/${role.id}/edit`}>
                          <Button type="button" size="icon-sm" variant="ghost">
                            <Pencil className="size-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                        </Link>
                      ) : null}
                      {canDelete && !role.isSystem ? (
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className={cn("text-destructive hover:text-destructive")}
                          disabled={role.usersCount > 0}
                          title={role.usersCount > 0 ? "Reassign users before deleting" : "Delete role"}
                          onClick={() => {
                            setDeleteTarget(role);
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
        <AppPagination meta={meta} onPageChange={setPage} noun="role" loading={loading} />
      </div>

      <ConfirmDestructiveModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete role"
        itemName={deleteTarget ? formatAdminRole(deleteTarget.name) : undefined}
        description="Users must be reassigned before a role can be removed. This cannot be undone."
        onConfirm={handleDelete}
        isLoading={deleteLoading}
        error={deleteError}
        confirmLabel="Delete role"
        loadingLabel="Deleting..."
      />
    </div>
  );
}