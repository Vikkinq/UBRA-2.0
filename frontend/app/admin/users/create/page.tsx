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
import { fetchAdminSubscriptionPlanOptions } from "@/lib/api/admin-plans";
import { createAdminUser, fetchAdminRoleOptions } from "@/lib/api/admin-users";
import type { AdminRoleOption, AdminSubscriptionPlanOption, AdminUserFormValues } from "@/lib/types/admin-users";
import { emptyAdminUserFormValues, hasSubscriptionRole } from "@/lib/types/admin-users";

export default function AdminUserCreatePage() {
  const router = useRouter();
  const [values, setValues] = useState<AdminUserFormValues>(emptyAdminUserFormValues);
  const [roleOptions, setRoleOptions] = useState<AdminRoleOption[]>([]);
  const [planOptions, setPlanOptions] = useState<AdminSubscriptionPlanOption[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminRoleOptions().then(setRoleOptions).catch(() => setRoleOptions([]));
  }, []);

  useEffect(() => {
    fetchAdminSubscriptionPlanOptions()
      .then((plans) => {
        setPlanOptions(plans);
        setValues((prev) => {
          if (prev.plan_id !== "") return prev;
          const defaultPlan = plans.find((plan) => plan.is_default) ?? plans[0];
          return defaultPlan ? { ...prev, plan_id: defaultPlan.id } : prev;
        });
      })
      .catch(() => setPlanOptions([]));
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
      await createAdminUser(values);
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

  const canSubmit = !hasSubscriptionRole(values.role) || (values.plan_id !== "" && !!values.period_starts);

  return (
    <div>
      <AdminPageHeader title="Create user" description="Add a new account, role, and subscription." />

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <UserForm
          mode="create"
          values={values}
          onChange={setValues}
          roleOptions={roleOptions}
          planOptions={planOptions}
          disabled={submitting}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={submitting || !canSubmit}>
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
        fields={getUserFormSummaryFields(values, roleOptions, planOptions)}
        onConfirm={handleConfirmCreate}
        isLoading={submitting}
        error={confirmError}
        confirmLabel="Create user"
      />
    </div>
  );
}
