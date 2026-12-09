"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Shield } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { getRoleFormChanges } from "@/components/admin/roles/RoleConfirm";
import { RoleForm } from "@/components/admin/roles/RoleForm";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmUpdateModal } from "@/components/modals/ConfirmUpdateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { formatAdminRole } from "@/lib/admin-user-format";
import { fetchAdminPermissionCatalog, fetchAdminRole, updateAdminRole } from "@/lib/api/admin-roles";
import type { AdminRoleFormValues, PermissionCatalogGroups } from "@/lib/types/admin-roles";
import { emptyAdminRoleFormValues } from "@/lib/types/admin-roles";

export default function AdminRoleEditPage() {
  const params = useParams<{ id: string }>();
  const roleId = Number(params.id);
  const router = useRouter();

  const [values, setValues] = useState<AdminRoleFormValues>(emptyAdminRoleFormValues);
  const [baseline, setBaseline] = useState<AdminRoleFormValues | null>(null);
  const [nameLocked, setNameLocked] = useState(false);
  const [permissionsLocked, setPermissionsLocked] = useState(false);
  const [catalogGroups, setCatalogGroups] = useState<PermissionCatalogGroups>({});
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(roleId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    Promise.all([fetchAdminRole(roleId), fetchAdminPermissionCatalog()])
      .then(([role, catalog]) => {
        setCatalogGroups(catalog.groups);
        setNameLocked(role.nameLocked);
        setPermissionsLocked(role.permissionsLocked);
        const loaded: AdminRoleFormValues = {
          name: role.name,
          permissions: [...role.permissions],
        };
        setValues(loaded);
        setBaseline(loaded);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [roleId]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!baseline) return;
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmUpdate() {
    if (!baseline) return;

    setSubmitting(true);
    setConfirmError(null);

    const payload: Partial<AdminRoleFormValues> = {};

    if (!nameLocked && values.name !== baseline.name) {
      payload.name = values.name.trim();
    }

    if (!permissionsLocked) {
      payload.permissions = values.permissions;
    }

    try {
      await updateAdminRole(roleId, payload);
      notify.edit("Role", formatAdminRole(values.name));
      setConfirmOpen(false);
      router.push("/admin/roles");
      router.refresh();
    } catch (err) {
      setConfirmError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (!loading && (notFound || !baseline)) {
    return (
      <EmptyState
        icon={Shield}
        title="Role not found"
        description="This role may have been removed or you do not have access."
        action={
          <Link href="/admin/roles">
            <Button variant="outline">Back to roles</Button>
          </Link>
        }
      />
    );
  }

  const formChanges = baseline
    ? getRoleFormChanges(baseline, values, catalogGroups, {
        nameLocked,
        permissionsLocked,
      })
    : null;
  const changes = formChanges?.changes ?? [];

  return (
    <SkeletonReveal
      loading={loading}
      skeleton={<SkeletonLoader variant="form" layout="page" />}
    >
      <div>
        <AdminPageHeader title="Edit role" description="Update the role name and permission assignments." />

        <form onSubmit={handleFormSubmit} className="space-y-6">
          <RoleForm
            mode="edit"
            values={values}
            onChange={setValues}
            catalogGroups={catalogGroups}
            nameLocked={nameLocked}
            permissionsLocked={permissionsLocked}
            disabled={submitting}
          />

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting || changes.length === 0}>
              Review changes
            </Button>
            <Link href="/admin/roles">
              <Button type="button" variant="outline" disabled={submitting}>
                Cancel
              </Button>
            </Link>
          </div>
        </form>

        <ConfirmUpdateModal
          open={confirmOpen}
          onOpenChange={(open) => {
            if (!submitting) setConfirmOpen(open);
          }}
          entity="role"
          itemName={formatAdminRole(values.name)}
          changes={changes}
          unchanged={formChanges?.unchanged ?? []}
          onConfirm={handleConfirmUpdate}
          isLoading={submitting}
          error={confirmError}
          description={changes.length === 0 ? "No changes to save." : undefined}
        />
      </div>
    </SkeletonReveal>
  );
}