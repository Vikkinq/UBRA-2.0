"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Inbox, Pencil, Plus, RotateCcw, Trash2, UserX } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { UserQuickView } from "@/components/admin/users/UserQuickView";
import { AppPagination } from "@/components/AppPagination";
import { AppToolbar } from "@/components/AppToolbar";
import { ConfirmDestructiveModal } from "@/components/modals/ConfirmDestructiveModal";
import { GeneralConfirmationModal } from "@/components/modals/GeneralConfirmationModal";
import { StatusBadge } from "@/components/StatusBadge";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import {
  deleteAdminUser,
  fetchAdminRoleOptions,
  fetchAdminUsers,
  forceDeleteAdminUser,
  patchAdminUserStatus,
  restoreAdminUser,
} from "@/lib/api/admin-users";
import { formatAccountStatus, formatAdminRole } from "@/lib/admin-user-format";
import { formatDate, getInitials } from "@/lib/format";
import { hasPermission } from "@/lib/has-permission";
import type { AuthUser } from "@/lib/auth";
import type { AdminRoleOption, AdminUser } from "@/lib/types/admin-users";
import type { PaginationMeta } from "@/lib/types/job-applications";

const emptyFilters = { role: "", status: "" };

type GeneralAction = "restore" | "activate" | "suspend";

export default function AdminUsersPage() {
  const [actor, setActor] = useState<AuthUser | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [roleOptions, setRoleOptions] = useState<AdminRoleOption[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [trashedOnly, setTrashedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [quickViewId, setQuickViewId] = useState<number | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [forceOpen, setForceOpen] = useState(false);
  const [forceTarget, setForceTarget] = useState<AdminUser | null>(null);
  const [forceLoading, setForceLoading] = useState(false);
  const [forceError, setForceError] = useState<string | null>(null);

  const [generalOpen, setGeneralOpen] = useState(false);
  const [generalTarget, setGeneralTarget] = useState<AdminUser | null>(null);
  const [generalAction, setGeneralAction] = useState<GeneralAction>("restore");
  const [generalLoading, setGeneralLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api.get<AuthUser>("/user").then(({ data }) => setActor(data)).catch(() => setActor(null));
    fetchAdminRoleOptions().then(setRoleOptions).catch(() => setRoleOptions([]));
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchAdminUsers({
        page,
        perPage: 15,
        search: debouncedSearch || undefined,
        role: appliedFilters.role || undefined,
        status: trashedOnly ? undefined : appliedFilters.status || undefined,
        trashed: trashedOnly ? "only" : "",
      });
      setUsers(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, appliedFilters, trashedOnly, refreshKey]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filterFields = [
    {
      type: "select" as const,
      key: "role",
      label: "Role",
      placeholder: "Any role",
      options: roleOptions.map((r) => ({ label: formatAdminRole(r.name), value: r.name })),
    },
    {
      type: "select" as const,
      key: "status",
      label: "Status",
      placeholder: "Any status",
      options: [
        { label: "Active", value: "active" },
        { label: "Suspended", value: "suspended" },
      ],
    },
  ];

  function openGeneral(action: GeneralAction, user: AdminUser) {
    setGeneralAction(action);
    setGeneralTarget(user);
    setGeneralError(null);
    setGeneralOpen(true);
  }

  async function handleSoftDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteAdminUser(deleteTarget.id);
      notify.delete("User", deleteTarget.name);
      setDeleteOpen(false);
      setQuickViewId(null);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  }

  async function handleForceDelete() {
    if (!forceTarget) return;
    setForceLoading(true);
    setForceError(null);
    try {
      await forceDeleteAdminUser(forceTarget.id);
      notify.delete("User", forceTarget.name);
      setForceOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setForceError(getApiErrorMessage(err));
    } finally {
      setForceLoading(false);
    }
  }

  async function handleGeneralConfirm() {
    if (!generalTarget) return;
    setGeneralLoading(true);
    setGeneralError(null);

    try {
      if (generalAction === "restore") {
        await restoreAdminUser(generalTarget.id);
        notify.success("User restored", generalTarget.name);
      } else {
        const next = generalAction === "suspend" ? "suspended" : "active";
        await patchAdminUserStatus(generalTarget.id, next);
        notify.success(
          next === "suspended" ? "User suspended" : "User activated",
          generalTarget.name,
        );
      }
      setGeneralOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setGeneralError(getApiErrorMessage(err));
    } finally {
      setGeneralLoading(false);
    }
  }

  const generalCopy = (() => {
    switch (generalAction) {
      case "restore":
        return {
          title: "Restore user",
          description: "This account will be moved back to the active user list.",
          confirmLabel: "Restore",
          loadingLabel: "Restoring...",
        };
      case "suspend":
        return {
          title: "Suspend user",
          description: "They will be signed out and unable to log in until reactivated.",
          confirmLabel: "Suspend",
          loadingLabel: "Suspending...",
        };
      case "activate":
        return {
          title: "Activate user",
          description: "They will be able to sign in again with their credentials.",
          confirmLabel: "Activate",
          loadingLabel: "Activating...",
        };
    }
  })();

  const canCreate = hasPermission(actor, "create.users");
  const canUpdate = hasPermission(actor, "update.users");
  const canBan = hasPermission(actor, "ban.users");
  const canDelete = hasPermission(actor, "delete.users");

  return (
    <div>
      <AdminPageHeader
        title="User Management"
        description="View and manage accounts across the platform."
        actions={
          canCreate ? (
            <Link href="/admin/users/create">
              <Button className="gap-2">
                <Plus className="size-4" />
                Create user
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
        searchPlaceholder="Search name, email, username, or code…"
        extras={
          <div className="flex rounded-lg border border-border bg-background p-0.5">
            <Button
              type="button"
              size="sm"
              variant={trashedOnly ? "ghost" : "secondary"}
              onClick={() => {
                setTrashedOnly(false);
                setPage(1);
              }}
            >
              Active
            </Button>
            <Button
              type="button"
              size="sm"
              variant={trashedOnly ? "secondary" : "ghost"}
              onClick={() => {
                setTrashedOnly(true);
                setPage(1);
              }}
            >
              Trashed
            </Button>
          </div>
        }
        filterFields={filterFields}
        filterAppliedValues={appliedFilters}
        onFilterApply={(values) => {
          setAppliedFilters({ role: values.role ?? "", status: values.status ?? "" });
          setPage(1);
        }}
        onFilterClear={() => {
          setAppliedFilters(emptyFilters);
          setPage(1);
        }}
        recordCount={meta?.total ?? null}
        recordCountNoun="user"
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
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  Loading users…
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Inbox className="size-8 opacity-50" />
                    <p className="text-sm">{trashedOnly ? "No trashed users." : "No users found."}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9 rounded-lg">
                        {user.avatar_url ? <AvatarImage src={user.avatar_url} alt="" /> : null}
                        <AvatarFallback className="rounded-lg text-xs">{getInitials(user.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user.username ? `@${user.username}` : user.user_code}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">{user.email}</TableCell>
                  <TableCell>{formatAdminRole(user.role)}</TableCell>
                  <TableCell>
                    <StatusBadge status={formatAccountStatus(user.status)} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(user.created_at)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {hasPermission(actor, "view.users") ? (
                        <Button type="button" size="icon-sm" variant="ghost" onClick={() => setQuickViewId(user.id)}>
                          <Eye className="size-4" />
                          <span className="sr-only">View</span>
                        </Button>
                      ) : null}
                      {!trashedOnly && canUpdate ? (
                        <Link href={`/admin/users/${user.id}/edit`}>
                          <Button type="button" size="icon-sm" variant="ghost">
                            <Pencil className="size-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                        </Link>
                      ) : null}
                      {!trashedOnly && canBan ? (
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() =>
                            openGeneral(user.status === "active" ? "suspend" : "activate", user)
                          }
                          title={user.status === "active" ? "Suspend" : "Activate"}
                        >
                          <UserX className="size-4" />
                          <span className="sr-only">{user.status === "active" ? "Suspend" : "Activate"}</span>
                        </Button>
                      ) : null}
                      {!trashedOnly && canDelete ? (
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            setDeleteTarget(user);
                            setDeleteError(null);
                            setDeleteOpen(true);
                          }}
                        >
                          <Trash2 className="size-4" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      ) : null}
                      {trashedOnly && canDelete ? (
                        <>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => openGeneral("restore", user)}
                            title="Restore"
                          >
                            <RotateCcw className="size-4" />
                            <span className="sr-only">Restore</span>
                          </Button>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              setForceTarget(user);
                              setForceError(null);
                              setForceOpen(true);
                            }}
                          >
                            <Trash2 className="size-4" />
                            <span className="sr-only">Delete permanently</span>
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <AppPagination meta={meta} onPageChange={setPage} noun="user" loading={loading} />
      </div>

      <UserQuickView userId={quickViewId} onClose={() => setQuickViewId(null)} actor={actor} />

      <ConfirmDestructiveModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete user"
        itemName={deleteTarget?.name}
        description="The user will be moved to trash and can be restored later."
        onConfirm={handleSoftDelete}
        isLoading={deleteLoading}
        error={deleteError}
        confirmLabel="Delete user"
        loadingLabel="Deleting..."
      />

      <ConfirmDestructiveModal
        open={forceOpen}
        onOpenChange={setForceOpen}
        title="Delete user permanently"
        itemName={forceTarget?.name}
        description="This removes the account and all related data. This cannot be undone."
        requireConfirmationText={forceTarget?.email ?? ""}
        onConfirm={handleForceDelete}
        isLoading={forceLoading}
        error={forceError}
        confirmLabel="Delete permanently"
        loadingLabel="Deleting..."
      />

      <GeneralConfirmationModal
        open={generalOpen}
        onOpenChange={setGeneralOpen}
        title={generalCopy.title}
        description={generalCopy.description}
        itemName={generalTarget?.name}
        onConfirm={handleGeneralConfirm}
        isLoading={generalLoading}
        error={generalError}
        confirmLabel={generalCopy.confirmLabel}
        loadingLabel={generalCopy.loadingLabel}
      />
    </div>
  );
}