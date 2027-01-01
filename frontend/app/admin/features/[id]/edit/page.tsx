"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Puzzle } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { getFeatureFormChanges } from "@/components/admin/features/FeatureConfirm";
import { FeatureForm } from "@/components/admin/features/FeatureForm";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmUpdateModal } from "@/components/modals/ConfirmUpdateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Button } from "@/components/ui/button";
import { fetchAdminFeature, updateAdminFeature } from "@/lib/api/admin-features";
import type { AdminFeatureFormValues } from "@/lib/types/admin-features";
import { emptyAdminFeatureFormValues } from "@/lib/types/admin-features";

export default function AdminFeatureEditPage() {
  const params = useParams<{ id: string }>();
  const featureId = Number(params.id);
  const router = useRouter();

  const [values, setValues] = useState<AdminFeatureFormValues>(emptyAdminFeatureFormValues);
  const [baseline, setBaseline] = useState<AdminFeatureFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(featureId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    fetchAdminFeature(featureId)
      .then((feature) => {
        const loaded: AdminFeatureFormValues = {
          key: feature.key,
          name: feature.name,
          description: feature.description ?? "",
          type: feature.type,
          is_quantifiable: feature.is_quantifiable,
          price: feature.price ?? "",
          group: feature.group ?? "",
          sort_order: feature.sort_order,
          is_active: feature.is_active,
        };
        setValues(loaded);
        setBaseline(loaded);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [featureId]);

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
      await updateAdminFeature(featureId, values);
      notify.edit("Feature", values.name);
      setConfirmOpen(false);
      router.push("/admin/features");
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
        icon={Puzzle}
        title="Feature not found"
        description="This feature may have been removed or you do not have access."
        action={
          <Link href="/admin/features">
            <Button variant="outline">Back to features</Button>
          </Link>
        }
      />
    );
  }

  const formChanges = baseline ? getFeatureFormChanges(baseline, values) : null;
  const changes = formChanges?.changes ?? [];

  return (
    <SkeletonReveal
      loading={loading}
      skeleton={<SkeletonLoader variant="form" layout="page" />}
    >
      <div>
        <AdminPageHeader title="Edit feature" description="Update catalog metadata and limits behavior." />

        <form onSubmit={handleSubmit} className="space-y-6">
          <FeatureForm values={values} onChange={setValues} disabled={submitting} />
          <div className="flex gap-2">
            <Button type="submit" disabled={submitting || changes.length === 0}>
              Review changes
            </Button>
            <Link href="/admin/features">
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
          entity="feature"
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