"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ConfirmField } from "./confirm-types";
import { FieldsCard } from "./confirm-shared";

export interface ConfirmCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What kind of record this is, e.g. "Job Application". */
  entity: string;
  /** Short name for the record, e.g. "Frontend Engineer at Acme". */
  itemName?: string;
  description?: string;
  /** Values from the form the user just filled in. */
  fields: ConfirmField[];
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
}

/**
 * Second step after a create form: shows what will be saved and asks for confirmation.
 */
export function ConfirmCreateModal({
  open,
  onOpenChange,
  entity,
  itemName,
  description = "Review the details before saving.",
  fields,
  onConfirm,
  isLoading = false,
  error,
  confirmLabel = "Create",
  cancelLabel = "Back to form",
}: ConfirmCreateModalProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isLoading) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            >
              <Plus className="size-5" />
            </div>

            <div className="min-w-0 space-y-1 text-left">
              <DialogTitle>Create {entity}</DialogTitle>
              {itemName && <p className="break-words text-sm font-medium text-foreground">{itemName}</p>}
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <FieldsCard fields={fields} tone="neutral" />

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isLoading} onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button type="button" disabled={isLoading} onClick={onConfirm}>
            {isLoading ? "Creating..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}