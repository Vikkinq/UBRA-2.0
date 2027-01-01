"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Users } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { getUserFormChanges } from "@/components/admin/users/UserConfirm";
import { UserForm } from "@/components/admin/users/UserForm";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmUpdateModal } from "@/components/modals/ConfirmUpdateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { fetchAdminSubscriptionPlanOptions } from "@/lib/api/admin-plans";
import { fetchAdminRoleOptions, fetchAdminUser, updateAdminUser } from "@/lib/api/admin-users";
import { todayDateInputValue } from "@/lib/subscription-period";
import type { AdminRoleOption, AdminSubscriptionPlanOption, AdminUserFormValues } from "@/lib/types/admin-users";
import { emptyAdminUserFormValues, hasSubscriptionRole, upgradePreview } from "@/lib/types/admin-users";

export default function AdminUserEditPage() {
  const params = useParams<{ ulid: string }>();
  const userUlid = params.ulid;
  const router = useRouter();

  const [values, setValues] = useState<AdminUserFormValues>(emptyAdminUserFormValues);
  const [baseline, setBaseline] = useState<AdminUserFormValues | null>(null);
  const [roleOptions, setRoleOptions] = useState<AdminRoleOption[]>([]);
  const [planOptions, setPlanOptions] = useState<AdminSubscriptionPlanOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!userUlid) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    Promise.all([fetchAdminUser(userUlid), fetchAdminRoleOptions(), fetchAdminSubscriptionPlanOptions()])
      .then(([user, roles, plans]) => {
        setRoleOptions(roles);
        setPlanOptions(plans);

        const defaultPlan = plans.find((plan) => plan.is_default) ?? plans[0];
        const subscription = user.subscription;

        const loaded: AdminUserFormValues = {
          ...emptyAdminUserFormValues,
          name: user.name,
          email: user.email,
          username: user.username ?? "",
          contact: user.contact ?? "",
          role: user.role ?? "user",
          password: "",
          password_confirmation: "",
          status: user.status,
          plan_id: subscription?.plan_id ?? defaultPlan?.id ?? "",
          billing_cycle: subscription?.billing_cycle ?? "monthly",
          period_starts: subscription?.period_starts ?? subscription?.payment_due ?? todayDateInputValue(),
          upgrade_window: user.upgrade_window,
          subscription_baseline: subscription
            ? {
                ulid: subscription.ulid,
                plan_id: subscription.plan_id,
                billing_cycle: subscription.billing_cycle,
                amount: subscription.amount,
                status: subscription.status,
                payment_due: subscription.payment_due,
                period_starts: subscription.period_starts,
                billing_anchor_date: subscription.billing_anchor_date,
                period_ends: subscription.period_ends,
              }
            : null,
        };
        setValues(loaded);
        setBaseline(loaded);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [userUlid]);

  const upgrade = upgradePreview(values, planOptions);
  const blocked = !!upgrade && "reason" in upgrade;

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!baseline || blocked) return;
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmUpdate() {
    setSubmitting(true);
    setConfirmError(null);

    const subscriptionChanged = baseline !== null && (
      baseline.plan_id !== values.plan_id
      || baseline.billing_cycle !== values.billing_cycle
      || baseline.period_starts !== values.period_starts
    );
    const shouldSyncSubscription = hasSubscriptionRole(values.role) && (
      (baseline !== null && !hasSubscriptionRole(baseline.role))
      || baseline?.subscription_baseline === null
      || subscriptionChanged
    );

    const payload: Partial<AdminUserFormValues> = {
      name: values.name,
      email: values.email,
      username: values.username || undefined,
      contact: values.contact || undefined,
      role: values.role,
      status: values.status,
    };

    if (shouldSyncSubscription && baseline !== null) {
      payload.plan_id = values.plan_id;
      payload.billing_cycle = values.billing_cycle;
      payload.period_starts = values.period_starts;
      payload.subscription_baseline = baseline.subscription_baseline;
    }

    if (values.password) {
      payload.password = values.password;
      payload.password_confirmation = values.password_confirmation;
    }

    try {
      await updateAdminUser(userUlid, payload);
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

  if (!loading && (notFound || !baseline)) {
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

  const formChanges = baseline ? getUserFormChanges(baseline, values, planOptions) : null;

  return (
    <SkeletonReveal
      loading={loading}
      skeleton={<SkeletonLoader variant="form" layout="page" />}
    >
      <div>
        <AdminPageHeader title="Edit user" description="Update profile, role, status, and subscription." />

        <form onSubmit={handleFormSubmit} className="space-y-6">
        <UserForm
          mode="edit"
          values={values}
          onChange={setValues}
          roleOptions={roleOptions}
          planOptions={planOptions}
          disabled={submitting}
        />

        <div className="flex gap-2">
          <Button type="submit" disabled={submitting || blocked || (hasSubscriptionRole(values.role) && values.plan_id === "")}>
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
          changes={formChanges?.changes ?? []}
          unchanged={formChanges?.unchanged ?? []}
          onConfirm={handleConfirmUpdate}
          isLoading={submitting}
          error={confirmError}
        />
      </div>
    </SkeletonReveal>
  );
}
