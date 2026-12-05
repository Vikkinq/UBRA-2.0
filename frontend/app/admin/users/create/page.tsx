"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getUserFormSummaryFields } from "@/components/admin/users/UserConfirm";
import { UserForm } from "@/components/admin/users/UserForm";
import { ConfirmCreateModal } from "@/components/modals/ConfirmCreateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { createAdminUser, fetchAdminRoleOptions } from "@/lib/api/admin-users";
import type { AdminRoleOption, AdminUserFormValues } from "@/lib/types/admin-users";
import { emptyAdminUserFormValues } from "@/lib/types/admin-users";

export default function AdminUserCreatePage() {
  const router = useRouter();
  const [values, setValues] = useState<AdminUserFormValues>(emptyAdminUserFormValues);
  const [roleOptions, setRoleOptions] = useState<AdminRoleOption[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminRoleOptions().then(setRoleOptions).catch(() => setRoleOptions([]));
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
      await createAdminUser({
        name: values.name,
        email: values.email,
        username: values.username || undefined,
        contact: values.contact || undefined,
        role: values.role,
        password: values.password,
        password_confirmation: values.password_confirmation,
        status: values.status,
      });
      notify.create("User", values.name);
      setConfirmOpen(false);
      router.push("/admin/users");
      router.refresh();
    } catch (err) {
      setConfirmError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <AdminPageHeader title="Create user" description="Add a new account and assign a role." />

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <UserForm
          mode="create"
          values={values}
          onChange={setValues}
          roleOptions={roleOptions}
          disabled={submitting}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={submitting}>
            Review & create
          </Button>
          <Link href="/admin/users">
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
        entity="user"
        itemName={values.name || values.email}
        fields={getUserFormSummaryFields(values, roleOptions)}
        onConfirm={handleConfirmCreate}
        isLoading={submitting}
        error={confirmError}
        confirmLabel="Create user"
      />
    </div>
  );
}