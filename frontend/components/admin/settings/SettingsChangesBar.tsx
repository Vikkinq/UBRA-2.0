"use client";

import { Button } from "@/components/ui/button";

type SettingsChangesBarProps = {
  visible: boolean;
  saving: boolean;
  canSave: boolean;
  onDiscard: () => void;
  onSave: () => void;
};

export function SettingsChangesBar({ visible, saving, canSave, onDiscard, onSave }: SettingsChangesBarProps) {
  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div
        className="pointer-events-auto flex flex-col gap-3 rounded-xl border border-border bg-background/95 px-4 py-3 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:flex-row sm:items-center"
        role="region"
        aria-label="Unsaved settings"
      >
        <p className="text-sm text-muted-foreground sm:min-w-0 sm:flex-1">
          You have unsaved changes
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={onDiscard}>
            Discard
          </Button>
          <Button type="button" disabled={saving || !canSave} onClick={onSave}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}