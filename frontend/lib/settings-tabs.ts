import type { LucideIcon } from "lucide-react";
import { FileDigit, Settings2 } from "lucide-react";

export const SETTINGS_TAB_IDS = ["general", "document-number"] as const;

export type SettingsTabId = (typeof SETTINGS_TAB_IDS)[number];

export const DEFAULT_SETTINGS_TAB: SettingsTabId = "general";

export function isSettingsTab(value: string | null | undefined): value is SettingsTabId {
  return value != null && (SETTINGS_TAB_IDS as readonly string[]).includes(value);
}

export type SettingsTabConfig = {
  id: SettingsTabId;
  label: string;
  icon: LucideIcon;
  category: "general" | "document_number";
};

export const settingsTabConfigs: Record<SettingsTabId, SettingsTabConfig> = {
  general: {
    id: "general",
    label: "General",
    icon: Settings2,
    category: "general",
  },
  "document-number": {
    id: "document-number",
    label: "Document No.",
    icon: FileDigit,
    category: "document_number",
  },
};

export function getSettingsTabConfig(tab: SettingsTabId): SettingsTabConfig {
  return settingsTabConfigs[tab];
}