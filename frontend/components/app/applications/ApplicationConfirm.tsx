import type { ReactNode } from "react";

import { StatusBadge } from "@/components/StatusBadge";
import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import { isEmptyValue } from "@/components/modals/confirm-shared";
import { formatAppliedDate, formatSalaryRange } from "@/lib/format";
import type { CompanyOption, FilterOption, JobApplication } from "@/lib/types/job-applications";

import type { ApplicationFormValues } from "./ApplicationFormFields";

export interface ApplicationConfirmContext {
  statusOptions: FilterOption[];
  employmentTypeOptions: FilterOption[];
  sourceOptions: FilterOption[];
  companyOptions: CompanyOption[];
  industryOptions: FilterOption[];
}

function optionLabel(options: FilterOption[], id: string): string | null {
  if (!id) return null;
  return options.find((option) => String(option.value) === id)?.label ?? null;
}

function companyLabel(values: ApplicationFormValues, context: ApplicationConfirmContext): string | null {
  if (values.companyMode === "existing") {
    const company = context.companyOptions.find((item) => String(item.id) === values.companyId);
    return company?.name ?? null;
  }
  return values.companyName.trim() || null;
}

function salaryLabel(values: ApplicationFormValues): string | null {
  const min = values.salaryMin.trim();
  const max = values.salaryMax.trim();
  if (!min && !max) return null;

  const currency = values.salaryCurrency || "PHP";
  if (min && max) return `${currency} ${min} – ${max}`;
  if (min) return `${currency} ${min}+`;
  return `Up to ${currency} ${max}`;
}

/** Build the list of form fields for the create confirmation modal. */
export function getApplicationFormSummaryFields(
  values: ApplicationFormValues,
  context: ApplicationConfirmContext,
): ConfirmField[] {
  const statusName = optionLabel(context.statusOptions, values.statusId);

  return [
    { label: "Job title", value: values.jobTitle.trim() || null },
    { label: "Company", value: companyLabel(values, context) },
    {
      label: "Industry",
      value:
        values.companyMode === "new" ? optionLabel(context.industryOptions, values.industryId) : null,
    },
    { label: "Status", value: statusName ? <StatusBadge status={statusName} /> : null },
    { label: "Employment", value: optionLabel(context.employmentTypeOptions, values.employmentTypeId) },
    { label: "Location", value: values.location.trim() || null },
    { label: "Salary", value: salaryLabel(values) },
    { label: "Applied", value: values.appliedAt ? formatAppliedDate(values.appliedAt) : null },
    { label: "Source", value: optionLabel(context.sourceOptions, values.sourceId) },
    { label: "Job URL", value: values.jobUrl.trim() || null },
    {
      label: "Notes",
      value: values.notes.trim() ? (
        <span className="line-clamp-3 whitespace-pre-wrap">{values.notes.trim()}</span>
      ) : null,
    },
  ];
}

function normalizeCompareValue(value: ReactNode): string {
  if (value === null || value === undefined || value === false) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "[rich content]";
}

/** Compare baseline form values (when edit opened) with current form values. */
export function getApplicationFormChanges(
  before: ApplicationFormValues,
  after: ApplicationFormValues,
  context: ApplicationConfirmContext,
): { changes: ConfirmChange[]; unchanged: ConfirmField[] } {
  const beforeFields = getApplicationFormSummaryFields(before, context);
  const afterFields = getApplicationFormSummaryFields(after, context);

  const changes: ConfirmChange[] = [];
  const unchanged: ConfirmField[] = [];

  for (let i = 0; i < beforeFields.length; i++) {
    const label = beforeFields[i].label;
    const previous = beforeFields[i].value;
    const next = afterFields[i].value;

    if (normalizeCompareValue(previous) !== normalizeCompareValue(next)) {
      changes.push({ label, before: previous, after: next });
    } else if (!isEmptyValue(next)) {
      unchanged.push({ label, value: next });
    }
  }

  return { changes, unchanged };
}

/** "Frontend Engineer at Acme", or just the job title when there's no company. */
export function getApplicationItemName(application: JobApplication): string {
  const company = application.company?.name ?? application.company_name;
  return company ? `${application.job_title} at ${company}` : application.job_title;
}

export function getApplicationDraftItemName(values: ApplicationFormValues, context: ApplicationConfirmContext): string | null {
  const title = values.jobTitle.trim();
  if (!title) return null;
  const company = companyLabel(values, context);
  return company ? `${title} at ${company}` : title;
}

/** Saved record summary (used for delete confirmation). */
export function getApplicationSummaryFields(application: JobApplication): ConfirmField[] {
  const hasSalary = Boolean(application.salary_min || application.salary_max);

  return [
    { label: "Company", value: application.company?.name ?? application.company_name ?? null },
    { label: "Status", value: <StatusBadge status={application.status.name} /> },
    { label: "Employment", value: application.employment_type?.name ?? null },
    { label: "Location", value: application.location },
    { label: "Salary", value: hasSalary ? formatSalaryRange(application) : null },
    { label: "Applied", value: application.applied_at ? formatAppliedDate(application.applied_at) : null },
    { label: "Source", value: application.source?.name ?? null },
    {
      label: "Notes",
      value: application.notes ? <span className="line-clamp-3 whitespace-pre-wrap">{application.notes}</span> : null,
    },
  ];
}