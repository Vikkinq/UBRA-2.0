"use client";

import { Pencil, Plus, Trash2, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import { ChangesList, FieldsCard, pluralizeFields } from "@/components/modals/confirm-shared";

// Re-export types so existing imports from ConfirmDialog keep working.
export type { ConfirmField, ConfirmChange } from "@/components/modals/confirm-types";

/* -------------------------------------------------------------------------- */
/*  ConfirmDialog — delete (and legacy create/edit in one dialog).               */
/*  Prefer ConfirmCreateModal / ConfirmUpdateModal for new create/edit flows.  */
/* -------------------------------------------------------------------------- */

export type ConfirmType = "create" | "edit" | "delete";

const TYPE_CONFIG: Record<
  ConfirmType,
  {
    icon: LucideIcon;
    verb: string;
    description: string;
    confirmLabel: string;
    loadingLabel: string;
    cancelLabel: string;
    iconClassName: string;
    destructive: boolean;
  }
> = {
  create: {
    icon: Plus,
    verb: "Create",
    description: "Review the details before saving.",
    confirmLabel: "Create",
    loadingLabel: "Creating...",
    cancelLabel: "Cancel",
    iconClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    destructive: false,
  },
  edit: {
    icon: Pencil,
    verb: "Edit",
    description: "",
    confirmLabel: "Save Changes",
    loadingLabel: "Saving...",
    cancelLabel: "Back to editing",
    iconClassName: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    destructive: false,
  },
  delete: {
    icon: Trash2,
    verb: "Delete",
    description: "This action cannot be undone.",
    confirmLabel: "Delete",
    loadingLabel: "Deleting...",
    cancelLabel: "Cancel",
    iconClassName: "bg-destructive/10 text-destructive",
    destructive: true,
  },
};

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: ConfirmType;
  entity: string;
  itemName?: string;
  description?: string;
  fields?: ConfirmField[];
  changes?: ConfirmChange[];
  unchanged?: ConfirmField[];
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  type,
  entity,
  itemName,
  description,
  fields = [],
  changes = [],
  unchanged,
  onConfirm,
  isLoading = false,
  error,
  confirmLabel,
  cancelLabel,
}: ConfirmDialogProps) {
  const config = TYPE_CONFIG[type];
  const Icon = config.icon;

  const headerDescription =
    description ?? (type === "edit" ? `${pluralizeFields(changes.length)} will be updated.` : config.description);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isLoading) onOpenChange(next);
      }}
    >
      <DialogContent className={cn(type === "edit" ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div
              className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", config.iconClassName)}
              aria-hidden="true"
            >
              <Icon className="size-5" />
            </div>

            <div className="min-w-0 space-y-1 text-left">
              <DialogTitle>
                {config.verb} {entity}
              </DialogTitle>
              {itemName && <p className="break-words text-sm font-medium text-foreground">{itemName}</p>}
              <DialogDescription>{headerDescription}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {type === "edit" ? (
          <ChangesList changes={changes} unchanged={unchanged} />
        ) : (
          <FieldsCard fields={fields} tone={type === "delete" ? "danger" : "neutral"} />
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isLoading} onClick={() => onOpenChange(false)}>
            {cancelLabel ?? config.cancelLabel}
          </Button>
          <Button
            type="button"
            variant={config.destructive ? "destructive" : "default"}
            disabled={isLoading}
            onClick={onConfirm}
          >
            {isLoading ? config.loadingLabel : (confirmLabel ?? config.confirmLabel)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}