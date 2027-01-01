"use client";

import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";

import { FormModal } from "@/components/FormModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createMasterdataRecord,
  fetchIndustryOptions,
  updateMasterdataRecord,
} from "@/lib/api/admin-masterdata";
import type { MasterdataTabConfig } from "@/lib/masterdata-tabs";
import type {
  IndustryOption,
  MasterdataFormValues,
  MasterdataRecord,
} from "@/lib/types/admin-masterdata";
import {
  emptyCompanyFormValues,
  emptyKeyedFormValues,
  recordToFormValues,
} from "@/lib/types/admin-masterdata";
import type { MasterdataTabId } from "@/lib/masterdata-tabs";

type MasterdataFormModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: MasterdataTabId;
  config: MasterdataTabConfig;
  mode: "create" | "edit";
  record: MasterdataRecord | null;
  onSaved: () => void;
};

export function MasterdataFormModal({
  open,
  onOpenChange,
  tab,
  config,
  mode,
  record,
  onSaved,
}: MasterdataFormModalProps) {
  const [values, setValues] = useState<MasterdataFormValues>(() =>
    tab === "companies" ? emptyCompanyFormValues() : emptyKeyedFormValues(),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [industryOptions, setIndustryOptions] = useState<IndustryOption[]>([]);

  useEffect(() => {
    if (!open) return;

    setFieldErrors({});
    if (mode === "edit" && record) {
      setValues(recordToFormValues(tab, record));
    } else {
      setValues(tab === "companies" ? emptyCompanyFormValues() : emptyKeyedFormValues());
    }

    const needsIndustries = config.formFields.some((field) => field.type === "select");
    if (needsIndustries) {
      fetchIndustryOptions()
        .then(setIndustryOptions)
        .catch(() => setIndustryOptions([]));
    }
  }, [open, mode, record, tab, config.formFields]);

  function patch(partial: MasterdataFormValues) {
    setValues((prev) => ({ ...prev, ...partial }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});

    try {
      if (mode === "edit" && record) {
        await updateMasterdataRecord(tab, record.id, values);
        notify.edit(titleCaseNoun(config.noun), String(values.name));
      } else {
        await createMasterdataRecord(tab, values);
        notify.create(titleCaseNoun(config.noun), String(values.name));
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      const nextFieldErrors = extractFieldErrors(err);
      setFieldErrors(nextFieldErrors);
      if (Object.keys(nextFieldErrors).length === 0) {
        notify.error(getApiErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const title =
    mode === "edit" ? `Edit ${titleCaseNoun(config.noun)}` : `Add ${titleCaseNoun(config.noun)}`;

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      onSubmit={handleSubmit}
      isSubmitting={submitting}
      submitLabel={mode === "edit" ? "Save changes" : "Create"}
    >
      <div className="grid gap-4">
        {config.formFields.map((field) => {
          if (field.type === "switch") {
            const checked = values[field.name] === true;
            return (
              <div key={field.name} className="flex items-center gap-2">
                <Checkbox
                  id={`md-${field.name}`}
                  checked={checked}
                  disabled={submitting}
                  onCheckedChange={(next) => patch({ [field.name]: next === true })}
                />
                <Label htmlFor={`md-${field.name}`}>{field.label}</Label>
              </div>
            );
          }

          if (field.type === "select") {
            const selectValue = String(values[field.name] ?? "");
            return (
              <div key={field.name} className="grid gap-2">
                <Label htmlFor={`md-${field.name}`}>{field.label}</Label>
                <select
                  id={`md-${field.name}`}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm"
                  value={selectValue}
                  disabled={submitting}
                  onChange={(e) => patch({ [field.name]: e.target.value })}
                >
                  <option value="">{field.placeholder ?? "None"}</option>
                  {industryOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
                {fieldErrors[field.name] ? (
                  <p className="text-xs text-destructive">{fieldErrors[field.name]}</p>
                ) : null}
              </div>
            );
          }

          const isKeyField = field.name === "key";
          const keyDisabled = mode === "edit" && isKeyField;
          const inputType = field.type === "number" ? "number" : field.type === "url" ? "url" : "text";

          return (
            <div key={field.name} className="grid gap-2">
              <Label htmlFor={`md-${field.name}`}>{field.label}</Label>
              <Input
                id={`md-${field.name}`}
                type={inputType}
                value={String(values[field.name] ?? "")}
                disabled={submitting || keyDisabled}
                required={field.name === "name"}
                onChange={(e) => {
                  const value =
                    field.type === "number" ? Number(e.target.value || 0) : e.target.value;
                  patch({ [field.name]: value });
                }}
              />
              {keyDisabled ? (
                <p className="text-xs text-muted-foreground">Keys cannot be changed after creation.</p>
              ) : null}
              {fieldErrors[field.name] ? (
                <p className="text-xs text-destructive">{fieldErrors[field.name]}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </FormModal>
  );
}

function titleCaseNoun(noun: string) {
  return noun.charAt(0).toUpperCase() + noun.slice(1);
}

function extractFieldErrors(err: unknown): Record<string, string> {
  if (!axios.isAxiosError(err)) return {};
  const errors = err.response?.data?.errors as Record<string, string[] | string> | undefined;
  if (!errors) return {};

  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(errors)) {
    if (Array.isArray(value)) {
      result[key] = value[0] ?? "";
    } else if (typeof value === "string") {
      result[key] = value;
    }
  }
  return result;
}