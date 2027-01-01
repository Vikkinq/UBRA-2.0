"use client";

import { CircleHelp } from "lucide-react";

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

export interface GeneralConfirmationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  itemName?: string;
  fields?: ConfirmField[];
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
  loadingLabel?: string;
}

/**
 * Non-destructive confirmations: restore, reactivate, suspend, and similar actions.
 */
export function GeneralConfirmationModal({
  open,
  onOpenChange,
  title,
  description,
  itemName,
  fields = [],
  onConfirm,
  isLoading = false,
  error,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loadingLabel = "Working...",
}: GeneralConfirmationModalProps) {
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
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <CircleHelp className="size-5" />
            </div>

            <div className="min-w-0 space-y-1 text-left">
              <DialogTitle>{title}</DialogTitle>
              {itemName ? <p className="break-words text-sm font-medium text-foreground">{itemName}</p> : null}
              {description ? <DialogDescription>{description}</DialogDescription> : null}
            </div>
          </div>
        </DialogHeader>

        {fields.length > 0 ? <FieldsCard fields={fields} tone="neutral" /> : null}

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isLoading} onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button type="button" disabled={isLoading} onClick={onConfirm}>
            {isLoading ? loadingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}