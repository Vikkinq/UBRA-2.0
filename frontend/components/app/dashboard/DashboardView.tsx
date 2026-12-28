"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarClock,
  MessageSquareReply,
  Route,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { AppHeader } from "@/components/AppHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { AuthUserPlan } from "@/lib/auth";
import { getApiErrorMessage } from "@/components/Toast";
import { formatDate, formatTime, getCompanyDisplayName } from "@/lib/format";
import { getStatusColorSet } from "@/lib/status-colors";
import { formatSubscriptionStatus } from "@/lib/subscription-format";
import type { SubscriptionStatusValue } from "@/lib/types/admin-subscriptions";
import type { DashboardPayload } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

function KpiCard({
  title,
  value,
  hint,
  icon: Icon,
}: {
  title: string;
  value: string;
  hint: string;
  icon: LucideIcon;
}) {
  return (
    <Card size="sm">
      <CardHeader className="border-b">
        <CardDescription className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" />
          {title}
        </CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

function StatusFunnelChart({ funnel }: { funnel: DashboardPayload["funnel"] }) {
  const max = Math.max(...funnel.map((stage) => stage.count), 1);

  return (
    <div className="space-y-3">
      {funnel.map((stage) => {
        const width = stage.count === 0 ? 0 : Math.max((stage.count / max) * 100, 8);
        const colors = getStatusColorSet(stage.label);

        return (
          <div key={stage.statusId} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 font-medium text-foreground">
                <span className={cn("size-2 rounded-full", colors.dot)} aria-hidden />
                {stage.label}
              </span>
              <span className="tabular-nums text-muted-foreground">{stage.count}</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className={cn("h-2 rounded-full transition-all", colors.dot)}
                style={{ width: `${width}%` }}
                role="presentation"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CurrentPlanCard({ plan }: { plan: AuthUserPlan }) {
  const subscription = plan.subscription;
  const pendingPlanName = plan.is_fallback && subscription?.status === "pending" ? subscription.plan_name : null;

  return (
    <Card size="sm">
      <CardHeader className="border-b sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardDescription className="flex items-center gap-2">
            <Sparkles className="size-4 text-muted-foreground" />
            Current plan
          </CardDescription>
          <CardTitle className="text-xl">{plan.name}</CardTitle>
        </div>
        {subscription ? <StatusBadge status={formatSubscriptionStatus(subscription.status as SubscriptionStatusValue)} /> : null}
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">
          {pendingPlanName
            ? `Your ${pendingPlanName} plan is waiting for payment. ${plan.name} features apply until it is paid.`
            : subscription?.period_ends
              ? `Renews or ends on ${formatDate(subscription.period_ends)}.`
              : "No expiry."}
        </p>
      </CardContent>
    </Card>
  );
}

export function DashboardView({ userName, plan }: { userName: string; plan: AuthUserPlan | null }) {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get<DashboardPayload>("/dashboard");
        if (!cancelled) setData(response.data);
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = data?.summary;

  return (
    <div className="flex flex-col gap-6">
      <AppHeader
        title="Dashboard"
        description={`Welcome back, ${userName}. Here is a snapshot of your job search.`}
      />

      {plan ? <CurrentPlanCard plan={plan} /> : null}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading dashboard…</p>
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Total applications"
              value={String(summary.totalApplications)}
              hint="All applications you are tracking"
              icon={Briefcase}
            />
            <KpiCard
              title="In pipeline"
              value={String(summary.activeInPipeline)}
              hint="Screening, interview, or offer stage"
              icon={Route}
            />
            <KpiCard
              title="Interviews"
              value={String(summary.totalInterviews)}
              hint="Scheduled and completed rounds"
              icon={CalendarClock}
            />
            <KpiCard
              title="Response rate"
              value={`${summary.responseRate}%`}
              hint={`${summary.respondedCount} of ${summary.totalApplications} moved past “Applied” or “Withdrawn”`}
              icon={MessageSquareReply}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader className="border-b">
                <CardTitle>Status funnel</CardTitle>
                <CardDescription>How many applications sit in each stage</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <StatusFunnelChart funnel={data.funnel} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="size-4 text-muted-foreground" />
                  This month
                </CardTitle>
                <CardDescription>Quick activity read</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="text-3xl font-semibold tabular-nums text-foreground">{summary.applicationsThisMonth}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Applications added this month</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Funnel bars scale to your busiest stage so you can spot where applications pile up.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="border-b sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Upcoming interviews</CardTitle>
                <CardDescription>Next five scheduled on your calendar</CardDescription>
              </div>
              <Link href="/interviews" className="text-sm font-medium text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              {data.upcomingInterviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">No upcoming interviews. Add one from the Interviews page.</p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {data.upcomingInterviews.map((interview) => (
                    <li key={interview.ulid} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-medium text-foreground">
                          {interview.round_name || interview.interview_type || "Interview"} ·{" "}
                          {getCompanyDisplayName(interview.job_application)}
                        </p>
                        <p className="text-sm text-muted-foreground">{interview.job_application.job_title}</p>
                      </div>
                      <p className="text-sm tabular-nums text-muted-foreground">
                        {interview.scheduled_at
                          ? `${formatDate(interview.scheduled_at)} · ${formatTime(interview.scheduled_at)}`
                          : "Unscheduled"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}