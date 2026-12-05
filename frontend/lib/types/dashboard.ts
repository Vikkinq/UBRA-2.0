import type { JobInterview } from "./job-interviews";

export interface DashboardSummary {
  totalApplications: number;
  activeInPipeline: number;
  totalInterviews: number;
  applicationsThisMonth: number;
  responseRate: number;
  respondedCount: number;
}

export interface DashboardFunnelStage {
  statusId: number;
  label: string;
  count: number;
}

export interface DashboardPayload {
  summary: DashboardSummary;
  funnel: DashboardFunnelStage[];
  upcomingInterviews: JobInterview[];
}