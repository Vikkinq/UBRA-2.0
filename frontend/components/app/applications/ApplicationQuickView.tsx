"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  CalendarClock,
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  History,
  Link2,
  MapPin,
  Pencil,
  Trash2,
} from "lucide-react";

import { StatusBadge } from "@/components/StatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppDrawer, AppDrawerFact, AppDrawerFacts, AppDrawerSection, type AppDrawerNav } from "@/components/AppDrawer";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/components/Toast";
import {
  getCompanyDisplayName,
  formatSalaryRange,
  formatAppliedDate,
  formatRelativeDate,
  formatDate,
  formatTime,
  getHostname,
} from "@/lib/format";
import { isOffPipelineStatus } from "@/lib/status-colors";
import type { JobApplicationDetail } from "@/lib/types/job-application-detail";
import { cn } from "@/lib/utils";
import type { FilterOption, JobApplication } from "@/lib/types/job-applications";

function StatusProgress({
  statuses,
  currentId,
  currentName,
}: {
  statuses: FilterOption[];
  currentId: number;
  currentName: string;
}) {
  const pipeline = statuses.filter((status) => !isOffPipelineStatus(status.label ?? ""));
  const currentIndex = pipeline.findIndex((status) => status.value === currentId);

  if (currentIndex === -1) return null;

  return (
    <div className="space-y-2">
      <div
        className="flex gap-1.5"
        role="img"
        aria-label={`Stage ${currentIndex + 1} of ${pipeline.length}: ${currentName}`}
      >
        {pipeline.map((status, i) => (
          <div
            key={status.value}
            title={status.label ?? undefined}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i < currentIndex && "bg-primary/50",
              i === currentIndex && "bg-primary",
              i > currentIndex && "bg-muted",
            )}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Stage {currentIndex + 1} of {pipeline.length}:{" "}
        <span className="font-medium text-foreground">{currentName}</span>
      </p>
    </div>
  );
}

function formatFileSize(bytes: number | null) {
  if (bytes === null || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatHistoryAction(action: string) {
  return action.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

interface ApplicationQuickViewProps {
  application: JobApplication | null;
  statusOptions: FilterOption[];
  nav?: AppDrawerNav;
  onClose: () => void;
  onEdit?: (application: JobApplication) => void;
  onDelete?: (application: JobApplication) => void;
}

export function ApplicationQuickView({
  application,
  statusOptions,
  nav,
  onClose,
  onEdit,
  onDelete,
}: ApplicationQuickViewProps) {
  const [lastApplication, setLastApplication] = useState<JobApplication | null>(application);
  const [detail, setDetail] = useState<JobApplicationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (application) setLastApplication(application);
  }, [application]);

  const listItem = application ?? lastApplication;
  const detailId = application?.ulid ?? null;
  const statusVersion = application?.status.id;

  useEffect(() => {
    if (detailId === null) {
      setDetail(null);
      setDetailError(null);
      return;
    }

    let cancelled = false;

    async function loadDetail() {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const response = await api.get<JobApplicationDetail | { data: JobApplicationDetail }>(
          `/job-applications/${detailId}`,
        );
        const payload = response.data;
        const loaded = payload && "data" in payload ? payload.data : payload;
        if (!cancelled) setDetail(loaded);
      } catch (err) {
        if (!cancelled) setDetailError(getApiErrorMessage(err));
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }

    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [detailId, statusVersion]);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timeout);
  }, [copied]);

  if (!listItem) return null;

  const data = detail ?? listItem;
  const company = getCompanyDisplayName(data);
  const relativeApplied = formatRelativeDate(data.applied_at);
  const interviews = detail?.interviews ?? [];
  const documents = detail?.documents ?? [];
  const history = detail?.history ?? [];

  async function copyJobUrl() {
    if (!data?.job_url) return;
    try {
      await navigator.clipboard.writeText(data.job_url);
      setCopied(true);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <AppDrawer
      open={application !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={data.job_title}
      avatarLabel={company}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="font-medium text-foreground">{company}</span>
          {data.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" />
              {data.location}
            </span>
          )}
        </span>
      }
      badge={<StatusBadge status={data.status.name} />}
      nav={nav}
      footer={
        onEdit || onDelete ? (
          <div className="flex gap-2">
            {onEdit && (
              <Button className="flex-1 gap-2" onClick={() => onEdit(listItem)}>
                <Pencil className="size-4" />
                Edit Application
              </Button>
            )}
            {onDelete && (
              <Button
                variant="outline"
                className="gap-2 text-destructive hover:text-destructive"
                onClick={() => onDelete(listItem)}
              >
                <Trash2 className="size-4" />
                Delete
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      <Tabs defaultValue="overview">
        <TabsList className="w-full">
          <TabsTrigger value="overview" className="flex-1">
            Overview
          </TabsTrigger>
          <TabsTrigger value="interviews" className="flex-1">
            Interviews
          </TabsTrigger>
          <TabsTrigger value="documents" className="flex-1">
            Documents
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-1">
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-5 space-y-6">
          <StatusProgress statuses={statusOptions} currentId={data.status.id} currentName={data.status.name} />

          <AppDrawerFacts>
            <AppDrawerFact icon={CalendarDays} label="Applied">
              {formatAppliedDate(data.applied_at)}
              {relativeApplied && (
                <span className="block text-xs font-normal text-muted-foreground">{relativeApplied}</span>
              )}
            </AppDrawerFact>
            <AppDrawerFact icon={Banknote} label="Salary">
              {formatSalaryRange(data)}
            </AppDrawerFact>
            <AppDrawerFact icon={Briefcase} label="Employment type">
              {data.employment_type?.name ?? "—"}
            </AppDrawerFact>
            <AppDrawerFact icon={Globe} label="Source">
              {data.source?.name ?? "—"}
            </AppDrawerFact>
          </AppDrawerFacts>

          {data.job_url && (
            <div className="flex items-center gap-2 rounded-lg border border-border p-2 pl-3">
              <Link2 className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{getHostname(data.job_url)}</span>
              <Button variant="ghost" size="icon" className="size-8" onClick={copyJobUrl} aria-label="Copy job link">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              </Button>
              <a
                href={data.job_url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
              >
                Open posting
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          )}

          <AppDrawerSection title="Notes">
            {data.notes ? (
              <p className="whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm leading-relaxed text-foreground">
                {data.notes}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                No notes yet. You can add some when you edit this application.
              </p>
            )}
          </AppDrawerSection>
        </TabsContent>

        <TabsContent value="interviews" className="mt-5">
          {detailLoading && !detail ? (
            <p className="text-sm text-muted-foreground">Loading interviews…</p>
          ) : detailError ? (
            <p className="text-sm text-destructive">{detailError}</p>
          ) : interviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No interviews linked yet. Schedule one from the{" "}
              <Link href="/interviews" className="font-medium text-primary hover:underline">
                Interviews
              </Link>{" "}
              page.
            </p>
          ) : (
            <ul className="space-y-3">
              {interviews.map((interview) => (
                <li key={interview.ulid} className="rounded-lg border border-border bg-muted/20 p-3 text-sm">
                  <p className="font-medium text-foreground">
                    {interview.round_name || interview.interview_type || "Interview"}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
                    <CalendarClock className="size-3.5" />
                    {interview.scheduled_at
                      ? `${formatDate(interview.scheduled_at)} · ${formatTime(interview.scheduled_at)}`
                      : "Unscheduled"}
                    {interview.duration ? ` · ${interview.duration} min` : ""}
                  </p>
                  {interview.interviewer_name && (
                    <p className="mt-1 text-muted-foreground">With {interview.interviewer_name}</p>
                  )}
                  {interview.location && <p className="mt-1 text-muted-foreground">{interview.location}</p>}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="documents" className="mt-5">
          {detailLoading && !detail ? (
            <p className="text-sm text-muted-foreground">Loading documents…</p>
          ) : detailError ? (
            <p className="text-sm text-destructive">{detailError}</p>
          ) : documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No documents attached to this application yet. Upload support can be added here later.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {documents.map((document) => (
                <li key={document.ulid} className="flex items-start gap-3 px-3 py-3 text-sm">
                  <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{document.file_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {document.type} · {formatFileSize(document.file_size)}
                      {document.mime_type ? ` · ${document.mime_type}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-5">
          {detailLoading && !detail ? (
            <p className="text-sm text-muted-foreground">Loading history…</p>
          ) : detailError ? (
            <p className="text-sm text-destructive">{detailError}</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No history entries yet. Status changes and updates will show up here.
            </p>
          ) : (
            <ol className="relative space-y-4 border-l border-border pl-4">
              {history.map((entry) => (
                <li key={entry.id} className="relative">
                  <span
                    className="absolute -left-[1.3rem] top-1 flex size-5 items-center justify-center rounded-full border border-border bg-background"
                    aria-hidden
                  >
                    <History className="size-3 text-muted-foreground" />
                  </span>
                  <p className="text-sm font-medium text-foreground">{formatHistoryAction(entry.action)}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(entry.changed_at, "—")} · {formatTime(entry.changed_at)}
                  </p>
                  {(entry.from_status || entry.to_status) && (
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      {entry.from_status ? <StatusBadge status={entry.from_status.name} /> : <span>—</span>}
                      <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                      {entry.to_status ? <StatusBadge status={entry.to_status.name} /> : <span>—</span>}
                    </p>
                  )}
                  {entry.note && (
                    <p className="mt-2 rounded-md bg-muted/40 p-2 text-sm text-muted-foreground">{entry.note}</p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </TabsContent>
      </Tabs>
    </AppDrawer>
  );
}