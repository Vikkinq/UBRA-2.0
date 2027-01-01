"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";

type SettingsChangesBarProps = {
  visible: boolean;
  saving: boolean;
  canSave: boolean;
  onDiscard: () => void;
  onSave: () => void;
};

export function SettingsChangesBar({ visible, saving, canSave, onDiscard, onSave }: SettingsChangesBarProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!visible || !mounted) {
    return null;
  }

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex justify-center px-4 sm:bottom-6">
      <div
        className="pointer-events-auto flex w-full max-w-lg flex-col gap-3 rounded-xl border border-border bg-background/95 px-4 py-3 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:flex-row sm:items-center"
        role="region"
        aria-label="Unsaved settings"
      >
        <p className="text-sm text-muted-foreground sm:min-w-0 sm:flex-1">
          You have unsaved changes
        </p>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <Button type="button" variant="outline" disabled={saving} onClick={onDiscard}>
            Discard
          </Button>
          <Button type="button" disabled={saving || !canSave} onClick={onSave}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}