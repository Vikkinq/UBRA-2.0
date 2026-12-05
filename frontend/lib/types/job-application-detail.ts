import type { NamedRelation, JobApplication } from "./job-applications";

export interface ApplicationDocument {
  id: number;
  document_code: string;
  type: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface ApplicationHistoryEntry {
  id: number;
  action: string;
  note: string | null;
  changed_at: string;
  from_status: NamedRelation | null;
  to_status: NamedRelation | null;
}

export interface ApplicationInterviewSummary {
  id: number;
  interview_type: string | null;
  round_name: string | null;
  scheduled_at: string | null;
  duration: number | null;
  location: string | null;
  meeting_url: string | null;
  interviewer_name: string | null;
  outcome: string | null;
}

export interface JobApplicationDetail extends JobApplication {
  interviews: ApplicationInterviewSummary[];
  documents: ApplicationDocument[];
  history: ApplicationHistoryEntry[];
}