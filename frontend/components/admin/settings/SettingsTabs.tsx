"use client";

import { SETTINGS_TAB_IDS, settingsTabConfigs, type SettingsTabId } from "@/lib/settings-tabs";
import { cn } from "@/lib/utils";

type SettingsTabsProps = {
  activeTab: SettingsTabId;
  onTabChange: (tab: SettingsTabId) => void;
};

export function SettingsTabs({ activeTab, onTabChange }: SettingsTabsProps) {
  return (
    <nav className="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Settings sections">
      {SETTINGS_TAB_IDS.map((tabId) => {
        const config = settingsTabConfigs[tabId];
        const Icon = config.icon;
        const isActive = tabId === activeTab;

        return (
          <button
            key={tabId}
            type="button"
            onClick={() => onTabChange(tabId)}
            className={cn(
              "flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors lg:w-full",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{config.label}</span>
          </button>
        );
      })}
    </nav>
  );
}