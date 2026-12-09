import type { ReactNode } from "react";

import type { SkeletonVariant } from "@/lib/admin-skeleton-variant";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

type SkeletonLoaderProps = {
  variant?: SkeletonVariant;
  /** `page` = header + main blocks; `content` = main blocks only (in-page fetch while chrome is visible). */
  layout?: "page" | "content";
  className?: string;
  tableColumns?: number;
  tableRows?: number;
};

function PageHeaderSkeleton({ withActions = true }: { withActions?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-8 w-52 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {withActions ? <Skeleton className="h-9 w-32 shrink-0" /> : null}
    </div>
  );
}

function ToolbarSkeleton() {
  return (
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-28" />
      </div>
    </div>
  );
}

type SkeletonTableBodyProps = {
  columns: number;
  rows?: number;
};

export function SkeletonTableBody({ columns, rows = 8 }: SkeletonTableBodyProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <TableRow
          key={rowIndex}
          className="animate-skeleton-row-in"
          style={{ animationDelay: `${rowIndex * 48}ms` }}
        >
          {Array.from({ length: columns }).map((_, columnIndex) => (
            <TableCell key={columnIndex}>
              <Skeleton
                className={cn(
                  "h-5",
                  columnIndex === columns - 1 ? "ml-auto h-8 w-24" : "w-full max-w-[12rem]",
                )}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function SkeletonSettingsPanel() {
  return (
    <div className="grid max-w-3xl gap-6">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function Stagger({ children }: { children: ReactNode }) {
  return <div className="skeleton-loader-stagger">{children}</div>;
}

function TablePageSkeleton({
  columns,
  rows,
  withToolbar,
}: {
  columns: number;
  rows: number;
  withToolbar: boolean;
}) {
  return (
    <Stagger>
      {withToolbar ? <ToolbarSkeleton /> : null}
      <div className="rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              {Array.from({ length: columns }).map((_, index) => (
                <TableHead key={index}>
                  <Skeleton className="h-4 w-20" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <SkeletonTableBody columns={columns} rows={rows} />
          </TableBody>
        </Table>
      </div>
      <Skeleton className="mt-4 h-10 w-full max-w-sm" />
    </Stagger>
  );
}

function CardsPageSkeleton({ withToolbar }: { withToolbar: boolean }) {
  return (
    <Stagger>
      {withToolbar ? <ToolbarSkeleton /> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="animate-skeleton-row-in space-y-3 rounded-xl border border-border p-4"
            style={{ animationDelay: `${index * 55}ms` }}
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-9 w-24" />
          </div>
        ))}
      </div>
    </Stagger>
  );
}

function FormPageSkeleton() {
  return (
    <Stagger>
      <div className="max-w-3xl space-y-3 rounded-xl border border-border p-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="mt-4 max-w-3xl space-y-3 rounded-xl border border-border p-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-2/3" />
      </div>
      <div className="mt-4 flex max-w-3xl gap-2">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-24" />
      </div>
    </Stagger>
  );
}

function DetailPageSkeleton() {
  return (
    <Stagger>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4 rounded-xl border border-border p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-32 w-full" />
        </div>
        <div className="space-y-4 rounded-xl border border-border p-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </Stagger>
  );
}

function DashboardPageSkeleton() {
  return (
    <Stagger>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="animate-skeleton-row-in space-y-3 rounded-xl border border-border p-4"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
    </Stagger>
  );
}

function SettingsPageSkeleton() {
  return (
    <Stagger>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
        <SkeletonSettingsPanel />
      </div>
    </Stagger>
  );
}

function MasterdataPageSkeleton() {
  return (
    <Stagger>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
        <TablePageSkeleton columns={5} rows={6} withToolbar />
      </div>
    </Stagger>
  );
}

function DefaultPageSkeleton() {
  return (
    <Stagger>
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    </Stagger>
  );
}

export function SkeletonLoader({
  variant = "default",
  layout = "page",
  className,
  tableColumns = 6,
  tableRows = 8,
}: SkeletonLoaderProps) {
  const withToolbar = layout === "page";
  const showHeader = layout === "page";

  let body: ReactNode;

  switch (variant) {
    case "table":
      body = <TablePageSkeleton columns={tableColumns} rows={tableRows} withToolbar={withToolbar} />;
      break;
    case "cards":
      body = <CardsPageSkeleton withToolbar={withToolbar} />;
      break;
    case "form":
      body = <FormPageSkeleton />;
      break;
    case "detail":
      body = <DetailPageSkeleton />;
      break;
    case "dashboard":
      body = <DashboardPageSkeleton />;
      break;
    case "settings":
      body = layout === "content" ? <SkeletonSettingsPanel /> : <SettingsPageSkeleton />;
      break;
    case "masterdata":
      body =
        layout === "content" ? (
          <TablePageSkeleton columns={tableColumns} rows={tableRows} withToolbar />
        ) : (
          <MasterdataPageSkeleton />
        );
      break;
    default:
      body = <DefaultPageSkeleton />;
      break;
  }

  return (
    <div className={cn("animate-skeleton-enter", className)} aria-busy="true" aria-live="polite">
      {showHeader ? <PageHeaderSkeleton withActions={variant !== "dashboard"} /> : null}
      {body}
    </div>
  );
}