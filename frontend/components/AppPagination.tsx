"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/lib/types/job-applications";
import { cn } from "@/lib/utils";

export type AppPaginationProps = {
  meta: PaginationMeta | null;
  onPageChange: (page: number) => void;
  /** Singular noun, e.g. "user" → "1–10 out of 25 users". */
  noun?: string;
  loading?: boolean;
  className?: string;
};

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
  interview: "interviews",
  record: "records",
};

type PaginationItem = number | "ellipsis";

export function AppPagination({
  meta,
  onPageChange,
  noun = "record",
  loading = false,
  className,
}: AppPaginationProps) {
  if (loading || !meta || meta.total <= 0) {
    return null;
  }

  const plural = pluralNoun(noun, meta.total);
  const from = meta.from ?? 0;
  const to = meta.to ?? 0;
  const items = buildPaginationItems(meta.currentPage, meta.lastPage);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
        <span className="font-medium text-foreground">
          {from.toLocaleString()}–{to.toLocaleString()}
        </span>{" "}
        out of {meta.total.toLocaleString()} {plural}
      </p>

      {meta.lastPage > 1 ? (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            disabled={meta.currentPage <= 1}
            onClick={() => onPageChange(meta.currentPage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" />
          </Button>

          {items.map((item, index) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${index}`}
                className="flex size-8 items-center justify-center text-sm text-muted-foreground"
                aria-hidden
              >
                …
              </span>
            ) : (
              <Button
                key={item}
                type="button"
                variant={item === meta.currentPage ? "default" : "outline"}
                size="icon"
                className="size-8"
                onClick={() => onPageChange(item)}
                aria-current={item === meta.currentPage ? "page" : undefined}
                aria-label={`Page ${item}`}
              >
                {item}
              </Button>
            ),
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            disabled={meta.currentPage >= meta.lastPage}
            onClick={() => onPageChange(meta.currentPage + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="size-4" />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}

function pluralNoun(noun: string, total: number) {
  if (total === 1) {
    return noun;
  }
  return PLURAL_NOUNS[noun] ?? (noun.endsWith("s") ? noun : `${noun}s`);
}

/** @internal Exported for unit tests if needed. */
export function buildPaginationItems(currentPage: number, lastPage: number): PaginationItem[] {
  if (lastPage <= 0) {
    return [];
  }

  if (lastPage <= 7) {
    return Array.from({ length: lastPage }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    const leading = [1, 2, 3, 4, 5].filter((page) => page <= lastPage);
    return [...leading, "ellipsis", lastPage];
  }

  if (currentPage >= lastPage - 3) {
    const trailingStart = Math.max(lastPage - 4, 3);
    const trailing = Array.from({ length: lastPage - trailingStart + 1 }, (_, index) => trailingStart + index);
    return [1, 2, "ellipsis", ...trailing];
  }

  return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", lastPage];
}