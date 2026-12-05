"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getPlanFormSummaryFields, planFormToPayload } from "@/components/admin/plans/PlanConfirm";
import { PlanForm } from "@/components/admin/plans/PlanForm";
import { ConfirmCreateModal } from "@/components/modals/ConfirmCreateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { createAdminPlan, fetchAdminFeatureOptions } from "@/lib/api/admin-plans";
import type { AdminPlanFormValues, FeatureOption } from "@/lib/types/admin-plans";
import { emptyAdminPlanFormValues } from "@/lib/types/admin-plans";

export default function AdminPlanCreatePage() {
  const router = useRouter();
  const [values, setValues] = useState<AdminPlanFormValues>(emptyAdminPlanFormValues);
  const [featureOptions, setFeatureOptions] = useState<FeatureOption[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminFeatureOptions().then(setFeatureOptions).catch(() => setFeatureOptions([]));
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirm() {
    setSubmitting(true);
    setConfirmError(null);
    try {
      await createAdminPlan(planFormToPayload(values));
      notify.create("Plan", values.name);
      setConfirmOpen(false);
      router.push("/admin/plans");
      router.refresh();
    } catch (err) {
      setConfirmError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <AdminPageHeader title="New plan" description="Define pricing and feature limits for a subscription tier." />

      <form onSubmit={handleSubmit} className="space-y-6">
        <PlanForm values={values} onChange={setValues} featureOptions={featureOptions} disabled={submitting} />
        <div className="flex gap-2">
          <Button type="submit" disabled={submitting || !values.name.trim()}>
            Review & create
          </Button>
          <Link href="/admin/plans">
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
        entity="plan"
        itemName={values.name}
        fields={getPlanFormSummaryFields(values)}
        onConfirm={handleConfirm}
        isLoading={submitting}
        error={confirmError}
        confirmLabel="Create plan"
      />
    </div>
  );
}