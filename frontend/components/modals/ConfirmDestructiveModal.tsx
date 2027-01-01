"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { ConfirmField } from "./confirm-types";
import { FieldsCard } from "./confirm-shared";

export interface ConfirmDestructiveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dialog title, e.g. "Delete user". */
  title: string;
  description?: string;
  itemName?: string;
  fields?: ConfirmField[];
  /**
   * When set, the user must type this value (case-insensitive) before confirming.
   * Use for permanent deletes (e.g. account email).
   */
  requireConfirmationText?: string;
  confirmationPrompt?: string;
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
  loadingLabel?: string;
}

/**
 * Destructive actions: soft delete, hard delete, and similar irreversible flows.
 */
export function ConfirmDestructiveModal({
  open,
  onOpenChange,
  title,
  description = "This action cannot be undone.",
  itemName,
  fields = [],
  requireConfirmationText,
  confirmationPrompt,
  onConfirm,
  isLoading = false,
  error,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  loadingLabel = "Deleting...",
}: ConfirmDestructiveModalProps) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (!open) setTyped("");
  }, [open]);

  const needsMatch = Boolean(requireConfirmationText?.trim());
  const matches =
    !needsMatch ||
    typed.trim().toLowerCase() === requireConfirmationText!.trim().toLowerCase();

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
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
              aria-hidden="true"
            >
              <Trash2 className="size-5" />
            </div>

            <div className="min-w-0 space-y-1 text-left">
              <DialogTitle>{title}</DialogTitle>
              {itemName ? <p className="break-words text-sm font-medium text-foreground">{itemName}</p> : null}
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {fields.length > 0 ? <FieldsCard fields={fields} tone="danger" /> : null}

        {needsMatch ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {confirmationPrompt ?? (
                <>
                  Type <span className="font-medium text-foreground">{requireConfirmationText}</span> to confirm.
                </>
              )}
            </p>
            <Label htmlFor="destructive-confirm-text" className="sr-only">
              Confirmation
            </Label>
            <Input
              id="destructive-confirm-text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={isLoading}
              autoComplete="off"
            />
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isLoading} onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button type="button" variant="destructive" disabled={isLoading || !matches} onClick={onConfirm}>
            {isLoading ? loadingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}