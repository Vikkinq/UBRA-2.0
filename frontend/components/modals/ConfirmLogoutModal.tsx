"use client";

import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ConfirmLogoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isLoading?: boolean;
  error?: string | null;
  /** Shown in the description, e.g. the signed-in user's name. */
  userName?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

/**
 * Asks for confirmation before ending the session.
 * Reusable from the app sidebar, admin shell, or settings.
 */
export function ConfirmLogoutModal({
  open,
  onOpenChange,
  onConfirm,
  isLoading = false,
  error,
  userName,
  confirmLabel = "Log out",
  cancelLabel = "Stay signed in",
}: ConfirmLogoutModalProps) {
  const description = userName
    ? `You are signed in as ${userName}. You will need to log in again to access your applications and data.`
    : "You will need to log in again to access your applications and data.";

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
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
              aria-hidden="true"
            >
              <LogOut className="size-5" />
            </div>

            <div className="min-w-0 space-y-1 text-left">
              <DialogTitle>Log out?</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isLoading} onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button type="button" variant="destructive" disabled={isLoading} onClick={onConfirm}>
            {isLoading ? "Logging out..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}