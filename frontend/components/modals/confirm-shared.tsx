"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { ConfirmChange, ConfirmField } from "./confirm-types";

export function isEmptyValue(value: ReactNode) {
  return value === null || value === undefined || value === false || value === "";
}

export function pluralizeFields(count: number) {
  return `${count} ${count === 1 ? "field" : "fields"}`;
}

export function FieldRow({ label, value }: ConfirmField) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 px-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-foreground">{value}</dd>
    </div>
  );
}

export function FieldsCard({
  fields,
  tone = "neutral",
}: {
  fields: ConfirmField[];
  tone?: "neutral" | "danger";
}) {
  const filled = fields.filter((field) => !isEmptyValue(field.value));
  const emptyCount = fields.length - filled.length;

  return (
    <div className="space-y-2">
      <dl
        className={cn(
          "max-h-64 divide-y overflow-y-auto rounded-lg border",
          tone === "danger"
            ? "divide-destructive/15 border-destructive/30 bg-destructive/5"
            : "divide-border border-border bg-muted/30",
        )}
      >
        {filled.map((field) => (
          <FieldRow key={field.label} {...field} />
        ))}
      </dl>
      {emptyCount > 0 && (
        <p className="text-xs text-muted-foreground">{pluralizeFields(emptyCount)} empty, not shown</p>
      )}
    </div>
  );
}

export function ChangesList({ changes, unchanged }: { changes: ConfirmChange[]; unchanged?: ConfirmField[] }) {
  return (
    <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
      {changes.map((change) => (
        <div key={change.label} className="space-y-1.5">
          <p className="text-sm font-medium text-foreground">{change.label}</p>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm">
              <span className="mb-1 block text-xs text-muted-foreground">Before</span>
              <div
                className={cn(
                  "break-words text-muted-foreground",
                  typeof change.before === "string" && change.before !== "" && "line-through decoration-red-500/50",
                )}
              >
                {isEmptyValue(change.before) ? <span className="italic">Empty</span> : change.before}
              </div>
            </div>

            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm">
              <span className="mb-1 block text-xs text-muted-foreground">After</span>
              <div className="break-words text-foreground">
                {isEmptyValue(change.after) ? <span className="italic text-muted-foreground">Empty</span> : change.after}
              </div>
            </div>
          </div>
        </div>
      ))}

      {unchanged && unchanged.length > 0 && (
        <details className="rounded-lg border border-border">
          <summary className="cursor-pointer px-3 py-2 text-sm text-muted-foreground">
            {pluralizeFields(unchanged.length)} unchanged
          </summary>
          <dl className="divide-y divide-border border-t border-border">
            {unchanged
              .filter((field) => !isEmptyValue(field.value))
              .map((field) => (
                <FieldRow key={field.label} {...field} />
              ))}
          </dl>
        </details>
      )}
    </div>
  );
}