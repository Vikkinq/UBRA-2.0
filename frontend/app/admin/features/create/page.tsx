"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getFeatureFormSummaryFields } from "@/components/admin/features/FeatureConfirm";
import { FeatureForm } from "@/components/admin/features/FeatureForm";
import { ConfirmCreateModal } from "@/components/modals/ConfirmCreateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { createAdminFeature } from "@/lib/api/admin-features";
import type { AdminFeatureFormValues } from "@/lib/types/admin-features";
import { emptyAdminFeatureFormValues } from "@/lib/types/admin-features";

export default function AdminFeatureCreatePage() {
  const router = useRouter();
  const [values, setValues] = useState<AdminFeatureFormValues>(emptyAdminFeatureFormValues);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirm() {
    setSubmitting(true);
    setConfirmError(null);
    try {
      await createAdminFeature(values);
      notify.create("Feature", values.name);
      setConfirmOpen(false);
      router.push("/admin/features");
      router.refresh();
    } catch (err) {
      setConfirmError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <AdminPageHeader title="Create feature" description="Add a catalog entry plans can include." />

      <form onSubmit={handleSubmit} className="space-y-6">
        <FeatureForm values={values} onChange={setValues} disabled={submitting} />
        <div className="flex gap-2">
          <Button type="submit" disabled={submitting || !values.key.trim() || !values.name.trim()}>
            Review & create
          </Button>
          <Link href="/admin/features">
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
        entity="feature"
        itemName={values.name}
        fields={getFeatureFormSummaryFields(values)}
        onConfirm={handleConfirm}
        isLoading={submitting}
        error={confirmError}
        confirmLabel="Create feature"
      />
    </div>
  );
}