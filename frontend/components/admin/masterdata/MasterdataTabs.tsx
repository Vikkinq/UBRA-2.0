"use client";

import type { MasterdataTabId } from "@/lib/masterdata-tabs";
import { MASTERDATA_TAB_IDS, masterdataTabConfigs } from "@/lib/masterdata-tabs";
import { cn } from "@/lib/utils";

type MasterdataTabsProps = {
  activeTab: MasterdataTabId;
  onTabChange: (tab: MasterdataTabId) => void;
};

export function MasterdataTabs({ activeTab, onTabChange }: MasterdataTabsProps) {
  return (
    <nav className="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Masterdata tables">
      {MASTERDATA_TAB_IDS.map((tabId) => {
        const config = masterdataTabConfigs[tabId];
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