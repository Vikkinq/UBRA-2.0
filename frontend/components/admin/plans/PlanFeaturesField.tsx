"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FeatureOption } from "@/lib/types/admin-plans";
import type { AdminPlanFormValues } from "@/lib/types/admin-plans";

type PlanFeaturesFieldProps = {
  options: FeatureOption[];
  values: AdminPlanFormValues;
  onChange: (values: AdminPlanFormValues) => void;
  disabled?: boolean;
};

function groupedOptions(options: FeatureOption[]): Record<string, FeatureOption[]> {
  const groups: Record<string, FeatureOption[]> = {};

  for (const option of options) {
    const label = option.group?.trim() || "General";
    groups[label] ??= [];
    groups[label].push(option);
  }

  return groups;
}

export function PlanFeaturesField({ options, values, onChange, disabled = false }: PlanFeaturesFieldProps) {
  const groups = groupedOptions(options);

  function rowFor(featureId: number) {
    return values.features.find((row) => row.feature_id === featureId);
  }

  function patchFeature(featureId: number, partial: Partial<AdminPlanFormValues["features"][number]>) {
    const existing = rowFor(featureId);
    const next = existing
      ? values.features.map((row) => (row.feature_id === featureId ? { ...row, ...partial } : row))
      : [
          ...values.features,
          {
            feature_id: featureId,
            enabled: true,
            value: null,
            unlimited: true,
            ...partial,
          },
        ];

    onChange({ ...values, features: next });
  }

  function toggleFeature(option: FeatureOption, enabled: boolean) {
    if (!enabled) {
      onChange({
        ...values,
        features: values.features.filter((row) => row.feature_id !== option.id),
      });
      return;
    }

    patchFeature(option.id, {
      enabled: true,
      unlimited: option.is_quantifiable,
      value: option.is_quantifiable ? null : null,
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-base">Included features</Label>
        <p className="text-sm text-muted-foreground">Select catalog features and limits for this plan.</p>
      </div>

      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active features in the catalog yet.</p>
      ) : (
        <div className="grid gap-4">
          {Object.entries(groups).map(([groupLabel, groupOptions]) => (
            <section key={groupLabel} className="rounded-xl border border-border bg-muted/30 p-4">
              <h3 className="mb-3 text-sm font-semibold">{groupLabel}</h3>
              <ul className="space-y-4">
                {groupOptions.map((option) => {
                  const row = rowFor(option.id);
                  const checked = Boolean(row?.enabled);

                  return (
                    <li key={option.id} className="space-y-2">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id={`plan-feature-${option.id}`}
                          checked={checked}
                          disabled={disabled}
                          onCheckedChange={(next) => toggleFeature(option, next === true)}
                          className="mt-1"
                        />
                        <Label htmlFor={`plan-feature-${option.id}`} className="cursor-pointer space-y-0.5">
                          <span className="block text-sm font-medium">{option.name}</span>
                          <span className="block font-mono text-xs text-muted-foreground">{option.key}</span>
                        </Label>
                      </div>

                      {checked && option.is_quantifiable ? (
                        <div className="ml-6 flex flex-wrap items-end gap-3">
                          <div className="grid gap-1">
                            <Label htmlFor={`plan-feature-value-${option.id}`} className="text-xs">
                              Limit
                            </Label>
                            <Input
                              id={`plan-feature-value-${option.id}`}
                              type="number"
                              min={0}
                              className="w-32"
                              disabled={disabled || row?.unlimited}
                              value={row?.unlimited ? "" : (row?.value ?? "")}
                              onChange={(e) =>
                                patchFeature(option.id, {
                                  unlimited: false,
                                  value: e.target.value === "" ? null : Number(e.target.value),
                                })
                              }
                              placeholder="—"
                            />
                          </div>
                          <div className="flex items-center gap-2 pb-2">
                            <Checkbox
                              id={`plan-feature-unlimited-${option.id}`}
                              checked={row?.unlimited ?? false}
                              disabled={disabled}
                              onCheckedChange={(next) =>
                                patchFeature(option.id, {
                                  unlimited: next === true,
                                  value: next === true ? null : row?.value ?? 0,
                                })
                              }
                            />
                            <Label htmlFor={`plan-feature-unlimited-${option.id}`} className="text-sm">
                              Unlimited
                            </Label>
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}