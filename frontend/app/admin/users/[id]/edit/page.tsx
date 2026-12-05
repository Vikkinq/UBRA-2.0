"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Users } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getUserFormChanges } from "@/components/admin/users/UserConfirm";
import { UserForm } from "@/components/admin/users/UserForm";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmUpdateModal } from "@/components/modals/ConfirmUpdateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { fetchAdminRoleOptions, fetchAdminUser, updateAdminUser } from "@/lib/api/admin-users";
import type { AdminRoleOption, AdminUserFormValues } from "@/lib/types/admin-users";
import { emptyAdminUserFormValues } from "@/lib/types/admin-users";

export default function AdminUserEditPage() {
  const params = useParams<{ id: string }>();
  const userId = Number(params.id);
  const router = useRouter();

  const [values, setValues] = useState<AdminUserFormValues>(emptyAdminUserFormValues);
  const [baseline, setBaseline] = useState<AdminUserFormValues | null>(null);
  const [roleOptions, setRoleOptions] = useState<AdminRoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(userId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    Promise.all([fetchAdminUser(userId), fetchAdminRoleOptions()])
      .then(([user, roles]) => {
        setRoleOptions(roles);
        const loaded: AdminUserFormValues = {
          name: user.name,
          email: user.email,
          username: user.username ?? "",
          contact: user.contact ?? "",
          role: user.role ?? "user",
          password: "",
          password_confirmation: "",
          status: user.status,
        };
        setValues(loaded);
        setBaseline(loaded);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [userId]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!baseline) return;
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmUpdate() {
    setSubmitting(true);
    setConfirmError(null);

    const payload: Partial<AdminUserFormValues> = {
      name: values.name,
      email: values.email,
      username: values.username || undefined,
      contact: values.contact || undefined,
      role: values.role,
      status: values.status,
    };

    if (values.password) {
      payload.password = values.password;
      payload.password_confirmation = values.password_confirmation;
    }

    try {
      await updateAdminUser(userId, payload);
      notify.edit("User", values.name);
      setConfirmOpen(false);
      router.push("/admin/users");
      router.refresh();
    } catch (err) {
      setConfirmError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading user…</p>;
  }

  if (notFound || !baseline) {
    return (
      <EmptyState
        icon={Users}
        title="User not found"
        description="This account may have been removed or you do not have access."
        action={
          <Link href="/admin/users">
            <Button variant="outline">Back to users</Button>
          </Link>
        }
      />
    );
  }

  const { changes, unchanged } = getUserFormChanges(baseline, values);

  return (
    <div>
      <AdminPageHeader title="Edit user" description="Update profile, role, and account status." />

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <UserForm
          mode="edit"
          values={values}
          onChange={setValues}
          roleOptions={roleOptions}
          disabled={submitting}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={submitting}>
            Review changes
          </Button>
          <Link href="/admin/users">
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
        entity="user"
        itemName={values.name}
        changes={changes}
        unchanged={unchanged}
        onConfirm={handleConfirmUpdate}
        isLoading={submitting}
        error={confirmError}
      />
    </div>
  );
}