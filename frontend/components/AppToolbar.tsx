"use client";

import type { ReactNode } from "react";
import { Search } from "lucide-react";

import { AppFilter, type AppFilterField } from "@/components/AppFilter";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface AppToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Extra controls beside search (e.g. active/trashed toggle). */
  extras?: ReactNode;
  filterFields?: AppFilterField[];
  filterAppliedValues?: Record<string, string>;
  onFilterApply?: (values: Record<string, string>) => void;
  onFilterClear?: () => void;
  filterLabel?: string;
  /** Total records for the current list query (usually pagination meta.total). */
  recordCount?: number | null;
  /** Noun for the count label, e.g. "user" → "12 users". */
  recordCountNoun?: string;
  recordCountLoading?: boolean;
  actions?: ReactNode;
  className?: string;
}

const PLURAL_NOUNS: Record<string, string> = {
  user: "users",
  role: "roles",
  plan: "plans",
  feature: "features",
  industry: "industries",
  company: "companies",
  "employment type": "employment types",
  "job source": "job sources",
  status: "statuses",
  application: "applications",
  subscription: "subscriptions",
};

function formatRecordLabel(total: number, noun: string) {
  if (total === 1) {
    return `${total.toLocaleString()} ${noun}`;
  }
  const plural = PLURAL_NOUNS[noun] ?? (noun.endsWith("s") ? noun : `${noun}s`);
  return `${total.toLocaleString()} ${plural}`;
}

/**
 * List toolbar: search, optional AppFilter, extras/actions, and record count (far right).
 */
export function AppToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search…",
  extras,
  filterFields,
  filterAppliedValues,
  onFilterApply,
  onFilterClear,
  filterLabel,
  recordCount,
  recordCountNoun = "record",
  recordCountLoading = false,
  actions,
  className,
}: AppToolbarProps) {
  const showFilter =
    filterFields &&
    filterFields.length > 0 &&
    filterAppliedValues &&
    onFilterApply &&
    onFilterClear;

  const showRecordCount = recordCount !== undefined || recordCountLoading;

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-muted/40 p-4 shadow-sm",
        className,
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full min-w-0 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              className="bg-background pl-9"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          {extras ? <div className="flex flex-wrap items-center gap-2">{extras}</div> : null}

          {showFilter ? (
            <AppFilter
              label={filterLabel}
              fields={filterFields}
              appliedValues={filterAppliedValues}
              onApply={onFilterApply}
              onClear={onFilterClear}
            />
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end lg:justify-end">
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}

          {showRecordCount ? (
            <p
              className="ml-auto text-sm tabular-nums text-muted-foreground lg:ml-0"
              aria-live="polite"
            >
              {recordCountLoading ? (
                "—"
              ) : recordCount !== null && recordCount !== undefined ? (
                <span>
                  <span className="font-medium text-foreground">{formatRecordLabel(recordCount, recordCountNoun)}</span>
                </span>
              ) : (
                "—"
              )}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}