"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Plus, SlidersHorizontal, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  AppFilter — button opens a floating panel (portal).                        */
/*                                                                            */
/*  Users add filters one at a time: "Add filter" → pick type → set value.     */
/*  Nothing is applied until they click Apply.                                  */
/* -------------------------------------------------------------------------- */

export interface AppFilterSelectField {
  type: "select";
  key: string;
  label: string;
  placeholder?: string;
  options: { label: string; value: string }[];
}

export interface AppFilterDateField {
  type: "date";
  key: string;
  label: string;
}

export interface AppFilterDateRangeField {
  type: "dateRange";
  label: string;
  fromKey: string;
  toKey: string;
}

export type AppFilterField = AppFilterSelectField | AppFilterDateField | AppFilterDateRangeField;

export interface AppFilterProps {
  label?: string;
  fields: AppFilterField[];
  appliedValues: Record<string, string>;
  onApply: (values: Record<string, string>) => void;
  onClear: () => void;
  className?: string;
}

const PANEL_WIDTH = 352;
const PANEL_MAX_HEIGHT = 420;

export function getAppFilterFieldId(field: AppFilterField): string {
  if (field.type === "dateRange") {
    return `dateRange:${field.fromKey}:${field.toKey}`;
  }
  return field.key;
}

function findFieldById(fields: AppFilterField[], id: string): AppFilterField | undefined {
  return fields.find((field) => getAppFilterFieldId(field) === id);
}

function emptyValuesForFields(fields: AppFilterField[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of fields) {
    if (field.type === "dateRange") {
      values[field.fromKey] = "";
      values[field.toKey] = "";
    } else {
      values[field.key] = "";
    }
  }
  return values;
}

function countActiveFilterValues(values: Record<string, string>, fields: AppFilterField[]) {
  let count = 0;
  for (const field of fields) {
    if (field.type === "dateRange") {
      const hasRange = (values[field.fromKey] ?? "").trim() !== "" || (values[field.toKey] ?? "").trim() !== "";
      if (hasRange) count += 1;
    } else if ((values[field.key] ?? "").trim() !== "") {
      count += 1;
    }
  }
  return count;
}

function rowIdsFromValues(values: Record<string, string>, fields: AppFilterField[]) {
  const ids: string[] = [];
  for (const field of fields) {
    const id = getAppFilterFieldId(field);
    if (field.type === "dateRange") {
      if ((values[field.fromKey] ?? "").trim() !== "" || (values[field.toKey] ?? "").trim() !== "") {
        ids.push(id);
      }
    } else if ((values[field.key] ?? "").trim() !== "") {
      ids.push(id);
    }
  }
  return ids;
}

const nativeSelectClassName =
  "flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

function ActiveFilterRow({
  field,
  values,
  onChange,
  onRemove,
}: {
  field: AppFilterField;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">{field.label}</p>
        <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0" onClick={onRemove} aria-label={`Remove ${field.label} filter`}>
          <Trash2 className="size-3.5 text-muted-foreground" />
        </Button>
      </div>

      {field.type === "select" && (
        <select
          className={nativeSelectClassName}
          value={values[field.key] ?? ""}
          onChange={(event) => onChange(field.key, event.target.value)}
        >
          <option value="">{field.placeholder ?? `Choose ${field.label.toLowerCase()}`}</option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {field.type === "date" && (
        <Input
          type="date"
          value={values[field.key] ?? ""}
          onChange={(event) => onChange(field.key, event.target.value)}
        />
      )}

      {field.type === "dateRange" && (
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">From</Label>
            <Input
              type="date"
              value={values[field.fromKey] ?? ""}
              onChange={(event) => onChange(field.fromKey, event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">To</Label>
            <Input
              type="date"
              value={values[field.toKey] ?? ""}
              onChange={(event) => onChange(field.toKey, event.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function AppFilter({
  label = "Filters",
  fields,
  appliedValues,
  onApply,
  onClear,
  className,
}: AppFilterProps) {
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [draft, setDraft] = useState(appliedValues);
  const [activeRowIds, setActiveRowIds] = useState<string[]>([]);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [panelStyle, setPanelStyle] = useState<{ top: number; left: number; maxHeight: number }>({
    top: 0,
    left: 0,
    maxHeight: PANEL_MAX_HEIGHT,
  });

  const activeCount = countActiveFilterValues(appliedValues, fields);

  const availableFieldIds = fields
    .map((field) => getAppFilterFieldId(field))
    .filter((id) => !activeRowIds.includes(id));

  const repositionPanel = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 8;
    let left = rect.left;
    if (left + PANEL_WIDTH > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - PANEL_WIDTH - margin);
    }

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openBelow = spaceBelow >= Math.min(PANEL_MAX_HEIGHT, spaceAbove);

    const maxHeight = Math.min(
      PANEL_MAX_HEIGHT,
      Math.max(200, openBelow ? spaceBelow - margin : spaceAbove - margin),
    );
    const top = openBelow ? rect.bottom + margin : Math.max(margin, rect.top - maxHeight - margin);

    setPanelStyle({ top, left, maxHeight });
  }, []);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) {
      setShowAddPicker(false);
      return;
    }

    setDraft(appliedValues);
    setActiveRowIds(rowIdsFromValues(appliedValues, fields));
    repositionPanel();
  }, [open, appliedValues, fields, repositionPanel]);

  useLayoutEffect(() => {
    if (!open) return;
    repositionPanel();
    window.addEventListener("resize", repositionPanel);
    window.addEventListener("scroll", repositionPanel, true);
    return () => {
      window.removeEventListener("resize", repositionPanel);
      window.removeEventListener("scroll", repositionPanel, true);
    };
  }, [open, repositionPanel]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function updateDraft(key: string, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function removeRow(rowId: string) {
    const field = findFieldById(fields, rowId);
    if (!field) return;

    setActiveRowIds((ids) => ids.filter((id) => id !== rowId));
    if (field.type === "dateRange") {
      setDraft((current) => ({ ...current, [field.fromKey]: "", [field.toKey]: "" }));
    } else {
      setDraft((current) => ({ ...current, [field.key]: "" }));
    }
  }

  function addRow(rowId: string) {
    if (!rowId || activeRowIds.includes(rowId)) return;
    setActiveRowIds((ids) => [...ids, rowId]);
    setShowAddPicker(false);
  }

  function buildValuesForApply() {
    const cleared = emptyValuesForFields(fields);
    for (const rowId of activeRowIds) {
      const field = findFieldById(fields, rowId);
      if (!field) continue;
      if (field.type === "dateRange") {
        cleared[field.fromKey] = draft[field.fromKey] ?? "";
        cleared[field.toKey] = draft[field.toKey] ?? "";
      } else {
        cleared[field.key] = draft[field.key] ?? "";
      }
    }
    return cleared;
  }

  function handleApply() {
    onApply(buildValuesForApply());
    setOpen(false);
  }

  function handleClear() {
    const cleared = emptyValuesForFields(fields);
    setDraft(cleared);
    setActiveRowIds([]);
    setShowAddPicker(false);
    onClear();
    setOpen(false);
  }

  const panel = open && mounted && (
    <div
      ref={panelRef}
      id={panelId}
      role="dialog"
      aria-label={`${label} panel`}
      style={{
        position: "fixed",
        top: panelStyle.top,
        left: panelStyle.left,
        width: PANEL_WIDTH,
        maxHeight: panelStyle.maxHeight,
        zIndex: 200,
      }}
      className="flex flex-col overflow-hidden rounded-lg border border-border bg-background shadow-xl"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => setOpen(false)} aria-label="Close filters">
          <X className="size-4" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {activeRowIds.length === 0 && !showAddPicker && (
          <p className="text-sm text-muted-foreground">No filters yet. Add one to narrow the list.</p>
        )}

        {activeRowIds.map((rowId) => {
          const field = findFieldById(fields, rowId);
          if (!field) return null;
          return (
            <ActiveFilterRow
              key={rowId}
              field={field}
              values={draft}
              onChange={updateDraft}
              onRemove={() => removeRow(rowId)}
            />
          );
        })}

        {showAddPicker && availableFieldIds.length > 0 && (
          <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
            <Label htmlFor={`${panelId}-add-type`} className="text-sm">
              Filter type
            </Label>
            <select
              id={`${panelId}-add-type`}
              className={nativeSelectClassName}
              defaultValue=""
              onChange={(event) => addRow(event.target.value)}
            >
              <option value="" disabled>
                Choose a filter…
              </option>
              {availableFieldIds.map((rowId) => {
                const field = findFieldById(fields, rowId);
                if (!field) return null;
                return (
                  <option key={rowId} value={rowId}>
                    {field.label}
                  </option>
                );
              })}
            </select>
            <Button type="button" variant="ghost" size="sm" className="h-7 px-2" onClick={() => setShowAddPicker(false)}>
              Cancel
            </Button>
          </div>
        )}
      </div>

      <div className="shrink-0 space-y-2 border-t border-border px-4 py-3">
        {availableFieldIds.length > 0 && !showAddPicker && (
          <Button type="button" variant="outline" size="sm" className="w-full gap-2" onClick={() => setShowAddPicker(true)}>
            <Plus className="size-4" />
            Add filter
          </Button>
        )}

        <FilterActions>
          <Button type="button" variant="outline" className="flex-1" onClick={handleClear}>
            Clear all
          </Button>
          <Button type="button" className="flex-1" onClick={handleApply}>
            Apply
          </Button>
        </FilterActions>
      </div>
    </div>
  );

  return (
    <div className={cn(className)}>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        className="gap-2"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <SlidersHorizontal className="size-4" />
        {label}
        {activeCount > 0 && (
          <span className="rounded-full bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">{activeCount}</span>
        )}
      </Button>

      {mounted && panel && createPortal(panel, document.body)}
    </div>
  );
}

function FilterActions({ children }: { children: ReactNode }) {
  return <div className="flex gap-2">{children}</div>;
}