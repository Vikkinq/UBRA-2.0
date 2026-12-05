"use client";

import { ImageIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SystemSettingRecord } from "@/lib/types/admin-settings";

type GeneralSettingsPanelProps = {
  settings: SystemSettingRecord[];
  onChange: (id: number, value: string) => void;
  disabled?: boolean;
};

function findByName(settings: SystemSettingRecord[], name: string): SystemSettingRecord | undefined {
  return settings.find((row) => row.name === name);
}

export function GeneralSettingsPanel({ settings, onChange, disabled = false }: GeneralSettingsPanelProps) {
  const appName = findByName(settings, "app_name");
  const appLogo = findByName(settings, "app_logo");

  return (
    <div className="grid max-w-2xl gap-8">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">General</h2>
        <p className="text-sm text-muted-foreground">Branding and application identity.</p>
      </div>

      {appName && (
        <div className="grid gap-2">
          <Label htmlFor="setting-app-name">Application name</Label>
          <Input
            id="setting-app-name"
            value={String(appName.value ?? "")}
            onChange={(e) => onChange(appName.id, e.target.value)}
            disabled={disabled}
            placeholder="UBRA"
          />
          {appName.description && <p className="text-xs text-muted-foreground">{appName.description}</p>}
        </div>
      )}

      {appLogo && (
        <div className="grid gap-3">
          <Label htmlFor="setting-app-logo">Application logo</Label>
          <div className="flex items-start gap-4 rounded-lg border border-dashed border-border bg-muted/30 p-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <ImageIcon className="size-7" aria-hidden />
            </div>
            <div className="grid min-w-0 flex-1 gap-2">
              <Input
                id="setting-app-logo"
                value={String(appLogo.value ?? "")}
                onChange={(e) => onChange(appLogo.id, e.target.value)}
                disabled={disabled}
                placeholder="Logo URL (upload coming soon)"
              />
              <p className="text-xs text-muted-foreground">
                {appLogo.description ?? "Placeholder until logo upload is available."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}