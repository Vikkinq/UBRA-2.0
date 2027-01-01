"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getRoleFormSummaryFields } from "@/components/admin/roles/RoleConfirm";
import { RoleForm } from "@/components/admin/roles/RoleForm";
import { ConfirmCreateModal } from "@/components/modals/ConfirmCreateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { createAdminRole, fetchAdminPermissionCatalog } from "@/lib/api/admin-roles";
import { formatAdminRole } from "@/lib/admin-user-format";
import type { AdminRoleFormValues, PermissionCatalogGroups } from "@/lib/types/admin-roles";
import { emptyAdminRoleFormValues } from "@/lib/types/admin-roles";

export default function AdminRoleCreatePage() {
  const router = useRouter();
  const [values, setValues] = useState<AdminRoleFormValues>(emptyAdminRoleFormValues);
  const [catalogGroups, setCatalogGroups] = useState<PermissionCatalogGroups>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminPermissionCatalog()
      .then((catalog) => setCatalogGroups(catalog.groups))
      .catch(() => setCatalogGroups({}));
  }, []);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmCreate() {
    setSubmitting(true);
    setConfirmError(null);

    try {
      await createAdminRole({
        name: values.name.trim(),
        permissions: values.permissions,
      });
      notify.create("Role", formatAdminRole(values.name));
      setConfirmOpen(false);
      router.push("/admin/roles");
      router.refresh();
    } catch (err) {
      setConfirmError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <AdminPageHeader title="Create role" description="Add a staff role and assign module permissions." />

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <RoleForm
          mode="create"
          values={values}
          onChange={setValues}
          catalogGroups={catalogGroups}
          disabled={submitting}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={submitting || !values.name.trim()}>
            Review & create
          </Button>
          <Link href="/admin/roles">
            <Button type="button" variant="outline" disabled={submitting}>
              Cancel
            </Button>
          </Link>
        </div>
      </form>

      <ConfirmCreateModal
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!submitting) setConfirmOpen(open);
        }}
        entity="role"
        itemName={formatAdminRole(values.name)}
        fields={getRoleFormSummaryFields(values, catalogGroups)}
        onConfirm={handleConfirmCreate}
        isLoading={submitting}
        error={confirmError}
        confirmLabel="Create role"
      />
    </div>
  );
}