import type { ReactNode } from "react";

import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import { isEmptyValue } from "@/components/modals/confirm-shared";
import { formatDate, formatTime, getCompanyDisplayName } from "@/lib/format";
import type { JobApplication } from "@/lib/types/job-applications";
import type { JobInterview } from "@/lib/types/job-interviews";

import type { InterviewFormValues } from "./InterviewFormFields";

function applicationLabel(applicationId: string, applications: JobApplication[]): string | null {
  if (!applicationId) return null;
  const application = applications.find((item) => String(item.id) === applicationId);
  if (!application) return null;
  return `${getCompanyDisplayName(application)} · ${application.job_title}`;
}

function scheduledLabel(values: InterviewFormValues): string {
  if (!values.date && !values.time) return "Unscheduled";
  if (values.date && values.time) {
    const iso = `${values.date}T${values.time}:00`;
    return `${formatDate(iso)} · ${formatTime(iso)}`;
  }
  if (values.date) return formatDate(`${values.date}T12:00:00`);
  return values.time;
}

export function getInterviewFormSummaryFields(
  values: InterviewFormValues,
  applications: JobApplication[],
): ConfirmField[] {
  return [
    { label: "Application", value: applicationLabel(values.jobApplicationId, applications) },
    { label: "Round", value: values.roundName.trim() || null },
    { label: "Type", value: values.interviewType.trim() || null },
    { label: "Scheduled", value: scheduledLabel(values) },
    { label: "Duration", value: values.duration.trim() ? `${values.duration.trim()} minutes` : null },
    { label: "Location", value: values.location.trim() || null },
    { label: "Meeting URL", value: values.meetingUrl.trim() || null },
    { label: "Interviewer", value: values.interviewerName.trim() || null },
    {
      label: "Notes",
      value: values.notes.trim() ? (
        <span className="line-clamp-3 whitespace-pre-wrap">{values.notes.trim()}</span>
      ) : null,
    },
    { label: "Outcome", value: values.outcome.trim() || null },
  ];
}

function normalizeCompareValue(value: ReactNode): string {
  if (value === null || value === undefined || value === false) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "[rich content]";
}

export function getInterviewFormChanges(
  before: InterviewFormValues,
  after: InterviewFormValues,
  applications: JobApplication[],
): { changes: ConfirmChange[]; unchanged: ConfirmField[] } {
  const beforeFields = getInterviewFormSummaryFields(before, applications);
  const afterFields = getInterviewFormSummaryFields(after, applications);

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

export function getInterviewDraftItemName(values: InterviewFormValues, applications: JobApplication[]): string | null {
  const applicationLine = applicationLabel(values.jobApplicationId, applications);
  const round = values.roundName.trim() || values.interviewType.trim();
  if (round && applicationLine) return `${applicationLine} — ${round}`;
  return applicationLine ?? (round || null);
}

export function getInterviewSummaryFields(interview: JobInterview): ConfirmField[] {
  return [
    {
      label: "Scheduled",
      value: interview.scheduled_at
        ? `${formatDate(interview.scheduled_at)} · ${formatTime(interview.scheduled_at)}`
        : "Unscheduled",
    },
    { label: "Round", value: interview.round_name },
    { label: "Type", value: interview.interview_type },
  ];
}