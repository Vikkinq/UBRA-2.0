"use client";

import { PlanFeaturesField } from "@/components/admin/plans/PlanFeaturesField";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminPlanFormValues, FeatureOption } from "@/lib/types/admin-plans";

type PlanFormProps = {
  values: AdminPlanFormValues;
  onChange: (values: AdminPlanFormValues) => void;
  featureOptions: FeatureOption[];
  disabled?: boolean;
};

export function PlanForm({ values, onChange, featureOptions, disabled = false }: PlanFormProps) {
  function patch(partial: Partial<AdminPlanFormValues>) {
    onChange({ ...values, ...partial });
  }

  return (
    <div className="grid max-w-3xl gap-10">
      <section className="space-y-4">
        <h2 className="text-base font-semibold">Details</h2>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="plan-name">Name</Label>
            <Input
              id="plan-name"
              value={values.name}
              onChange={(e) => patch({ name: e.target.value })}
              disabled={disabled}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="plan-slug">Slug</Label>
            <Input
              id="plan-slug"
              value={values.slug}
              onChange={(e) => patch({ slug: e.target.value })}
              disabled={disabled}
              placeholder="Auto-generated from name if empty"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="plan-description">Description</Label>
            <Textarea
              id="plan-description"
              value={values.description}
              onChange={(e) => patch({ description: e.target.value })}
              disabled={disabled}
              rows={3}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="plan-trial">Trial days</Label>
              <Input
                id="plan-trial"
                type="number"
                min={0}
                value={values.trial_days}
                onChange={(e) => patch({ trial_days: Number(e.target.value) })}
                disabled={disabled}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="plan-sort">Sort order</Label>
              <Input
                id="plan-sort"
                type="number"
                min={0}
                value={values.sort_order}
                onChange={(e) => patch({ sort_order: Number(e.target.value) })}
                disabled={disabled}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={values.is_default}
                disabled={disabled}
                onCheckedChange={(c) => patch({ is_default: c === true })}
              />
              Default plan
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={values.is_active}
                disabled={disabled}
                onCheckedChange={(c) => patch({ is_active: c === true })}
              />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={values.is_public}
                disabled={disabled}
                onCheckedChange={(c) => patch({ is_public: c === true })}
              />
              Public
            </label>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-base font-semibold">Pricing</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="plan-monthly">Monthly amount (PHP)</Label>
            <Input
              id="plan-monthly"
              type="number"
              min={0}
              step="0.01"
              value={values.monthly_amount}
              onChange={(e) => patch({ monthly_amount: e.target.value })}
              disabled={disabled}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="plan-yearly">Yearly amount (PHP)</Label>
            <Input
              id="plan-yearly"
              type="number"
              min={0}
              step="0.01"
              value={values.yearly_amount}
              onChange={(e) => patch({ yearly_amount: e.target.value })}
              disabled={disabled}
              required
            />
          </div>
        </div>
      </section>

      <section>
        <PlanFeaturesField
          options={featureOptions}
          values={values}
          onChange={onChange}
          disabled={disabled}
        />
      </section>
    </div>
  );
}