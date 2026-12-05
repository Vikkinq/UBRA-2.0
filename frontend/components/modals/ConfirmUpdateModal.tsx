"use client";

import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { ConfirmChange, ConfirmField } from "./confirm-types";
import { ChangesList, pluralizeFields } from "./confirm-shared";

export interface ConfirmUpdateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entity: string;
  itemName?: string;
  description?: string;
  /** Fields that differ between the old record and the new form values. */
  changes: ConfirmChange[];
  /** Optional fields that did not change (shown collapsed). */
  unchanged?: ConfirmField[];
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
}

/**
 * Second step after an edit form: shows before → after for each changed field.
 */
export function ConfirmUpdateModal({
  open,
  onOpenChange,
  entity,
  itemName,
  description,
  changes,
  unchanged,
  onConfirm,
  isLoading = false,
  error,
  confirmLabel = "Save changes",
  cancelLabel = "Back to editing",
}: ConfirmUpdateModalProps) {
  const headerDescription = description ?? `${pluralizeFields(changes.length)} will be updated.`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isLoading) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            >
              <Pencil className="size-5" />
            </div>

            <div className="min-w-0 space-y-1 text-left">
              <DialogTitle>Edit {entity}</DialogTitle>
              {itemName && <p className="break-words text-sm font-medium text-foreground">{itemName}</p>}
              <DialogDescription>{headerDescription}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ChangesList changes={changes} unchanged={unchanged} />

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
            {isLoading ? "Saving..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}