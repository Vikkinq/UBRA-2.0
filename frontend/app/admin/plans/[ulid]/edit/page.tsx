"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import {
  adminPlanToFormValues,
  getPlanFormChanges,
  planFormToPayload,
} from "@/components/admin/plans/PlanConfirm";
import { PlanForm } from "@/components/admin/plans/PlanForm";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmUpdateModal } from "@/components/modals/ConfirmUpdateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { fetchAdminFeatureOptions, fetchAdminPlan, updateAdminPlan } from "@/lib/api/admin-plans";
import type { AdminPlanFormValues, FeatureOption } from "@/lib/types/admin-plans";
import { emptyAdminPlanFormValues } from "@/lib/types/admin-plans";

export default function AdminPlanEditPage() {
  const params = useParams<{ ulid: string }>();
  const planUlid = params.ulid;
  const router = useRouter();

  const [values, setValues] = useState<AdminPlanFormValues>(emptyAdminPlanFormValues);
  const [baseline, setBaseline] = useState<AdminPlanFormValues | null>(null);
  const [featureOptions, setFeatureOptions] = useState<FeatureOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!planUlid) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    Promise.all([fetchAdminPlan(planUlid), fetchAdminFeatureOptions()])
      .then(([plan, options]) => {
        setFeatureOptions(options);
        const loaded = adminPlanToFormValues(plan);
        setValues(loaded);
        setBaseline(loaded);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [planUlid]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!baseline) return;
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirm() {
    setSubmitting(true);
    setConfirmError(null);
    try {
      await updateAdminPlan(planUlid, planFormToPayload(values));
      notify.edit("Plan", values.name);
      setConfirmOpen(false);
      router.push("/admin/plans");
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
        icon={CreditCard}
        title="Plan not found"
        description="This plan may have been removed or you do not have access."
        action={
          <Link href="/admin/plans">
            <Button variant="outline">Back to plans</Button>
          </Link>
        }
      />
    );
  }

  const formChanges = baseline ? getPlanFormChanges(baseline, values) : null;
  const changes = formChanges?.changes ?? [];

  return (
    <SkeletonReveal
      loading={loading}
      skeleton={<SkeletonLoader variant="form" layout="page" />}
    >
      <div>
        <AdminPageHeader title="Edit plan" description="Update pricing and feature limits." />

        <form onSubmit={handleSubmit} className="space-y-6">
          <PlanForm values={values} onChange={setValues} featureOptions={featureOptions} disabled={submitting} />
          <div className="flex gap-2">
            <Button type="submit" disabled={submitting || changes.length === 0}>
              Review changes
            </Button>
            <Link href="/admin/plans">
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
          entity="plan"
          itemName={values.name}
          changes={changes}
          unchanged={formChanges?.unchanged ?? []}
          onConfirm={handleConfirm}
          isLoading={submitting}
          error={confirmError}
        />
      </div>
    </SkeletonReveal>
  );
}