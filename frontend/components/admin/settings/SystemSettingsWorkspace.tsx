"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Settings } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { getSettingsConfirmChanges } from "@/components/admin/settings/get-settings-confirm-changes";
import { SettingsChangesBar } from "@/components/admin/settings/SettingsChangesBar";
import { SettingsPanelSkeleton } from "@/components/admin/settings/SettingsPanelSkeleton";
import { SettingsTabs } from "@/components/admin/settings/SettingsTabs";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmUpdateModal } from "@/components/modals/ConfirmUpdateModal";
import { notify, getApiErrorMessage } from "@/components/Toast";
import {
  cloneSettingsDraft,
  getChangedSettings,
  settingValueToWire,
} from "@/lib/admin-settings-draft";
import { bulkUpdateSystemSettings, fetchSystemSettings } from "@/lib/api/admin-settings";
import { hasPermission } from "@/lib/has-permission";
import { useUser } from "@/lib/session";
import {
  DEFAULT_SETTINGS_TAB,
  getSettingsTabConfig,
  isSettingsTab,
  type SettingsTabId,
} from "@/lib/settings-tabs";
import type { DocumentNumberScheme, SystemSettingRecord } from "@/lib/types/admin-settings";
import { cn } from "@/lib/utils";

const GeneralSettingsPanel = dynamic(
  () =>
    import("@/components/admin/settings/GeneralSettingsPanel").then((module) => module.GeneralSettingsPanel),
  { loading: () => <SettingsPanelSkeleton /> },
);

const DocumentNumberSettingsPanel = dynamic(
  () =>
    import("@/components/admin/settings/DocumentNumberSettingsPanel").then(
      (module) => module.DocumentNumberSettingsPanel,
    ),
  { loading: () => <SettingsPanelSkeleton /> },
);

export function SystemSettingsWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: SettingsTabId = isSettingsTab(tabParam) ? tabParam : DEFAULT_SETTINGS_TAB;

  const actor = useUser();
  const canUpdate = hasPermission(actor, "update.settings");

  const [baseline, setBaseline] = useState<SystemSettingRecord[]>([]);
  const [draft, setDraft] = useState<SystemSettingRecord[]>([]);
  const [mountedTabs, setMountedTabs] = useState<Partial<Record<SettingsTabId, boolean>>>({
    [activeTab]: true,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    if (tabParam != null && !isSettingsTab(tabParam)) {
      router.replace(`?tab=${DEFAULT_SETTINGS_TAB}`);
    }
  }, [tabParam, router]);

  useEffect(() => {
    setMountedTabs((current) => ({ ...current, [activeTab]: true }));
  }, [activeTab]);

  useEffect(() => {
    let cancelled = false;

    fetchSystemSettings()
      .then((rows) => {
        if (cancelled) return;
        setBaseline(rows);
        setDraft(cloneSettingsDraft(rows));
        setLoadError(null);
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(getApiErrorMessage(error, "Failed to load settings."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const changedSettings = useMemo(() => getChangedSettings(baseline, draft), [baseline, draft]);
  const isDirty = changedSettings.length > 0;

  const generalSettings = useMemo(() => draft.filter((row) => row.category === "general"), [draft]);
  const documentSettings = useMemo(
    () => draft.filter((row) => row.category === "document_number"),
    [draft],
  );

  function handleTabChange(nextTab: SettingsTabId) {
    setMountedTabs((current) => ({ ...current, [nextTab]: true }));
    router.replace(`?tab=${nextTab}`);
  }

  const updateDraftValue = useCallback((id: number, value: string | DocumentNumberScheme) => {
    setDraft((current) =>
      current.map((row) => (row.id === id ? { ...row, value } : row)),
    );
  }, []);

  function handleDiscard() {
    setDraft(cloneSettingsDraft(baseline));
    setConfirmError(null);
  }

  function handleRequestSave() {
    if (!canUpdate || !isDirty) return;
    setConfirmError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmSave() {
    setSaving(true);
    setConfirmError(null);

    try {
      const payload = changedSettings.map((row) => ({
        id: row.id,
        value: settingValueToWire(row),
      }));

      const updated = await bulkUpdateSystemSettings(payload);
      const updatedById = new Map(updated.map((row) => [row.id, row]));

      const nextBaseline = baseline.map((row) => updatedById.get(row.id) ?? row);
      setBaseline(nextBaseline);
      setDraft(cloneSettingsDraft(nextBaseline));
      setConfirmOpen(false);
      notify.success("Settings saved.");
    } catch (error) {
      setConfirmError(getApiErrorMessage(error, "Could not save settings."));
    } finally {
      setSaving(false);
    }
  }

  const confirmChanges = getSettingsConfirmChanges(baseline, draft, changedSettings);
  const tabConfig = getSettingsTabConfig(activeTab);

  if (!loading && loadError) {
    return (
      <div>
        <AdminPageHeader title="System Settings" description="Global configuration for the UBRA platform." />
        <EmptyState icon={Settings} title="Could not load settings" description={loadError} />
      </div>
    );
  }

  return (
    <>
      <SkeletonReveal
        loading={loading}
        skeleton={<SkeletonLoader variant="settings" layout="page" />}
      >
        <div className={cn(isDirty && "pb-24")}>
          <AdminPageHeader title="System Settings" description="Global configuration for the UBRA platform." />

          <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            <SettingsTabs activeTab={activeTab} onTabChange={handleTabChange} />

            <div className="min-w-0">
              {mountedTabs.general && (
                <div className={cn(activeTab !== "general" && "hidden")}>
                  <GeneralSettingsPanel
                    settings={generalSettings}
                    onChange={(id, value) => updateDraftValue(id, value)}
                    disabled={!canUpdate}
                  />
                </div>
              )}

              {mountedTabs["document-number"] && (
                <div className={cn(activeTab !== "document-number" && "hidden")}>
                  <DocumentNumberSettingsPanel
                    settings={documentSettings}
                    onChange={(id, scheme) => updateDraftValue(id, scheme)}
                    disabled={!canUpdate}
                  />
                </div>
              )}
            </div>
          </div>

          <ConfirmUpdateModal
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            entity={tabConfig.label}
            description="Review the settings below before applying them."
            changes={confirmChanges}
            onConfirm={handleConfirmSave}
            isLoading={saving}
            error={confirmError}
            confirmLabel="Confirm and save"
            cancelLabel="Back to editing"
          />
        </div>
      </SkeletonReveal>

      <SettingsChangesBar
        visible={isDirty && canUpdate}
        saving={saving}
        canSave={changedSettings.length > 0}
        onDiscard={handleDiscard}
        onSave={handleRequestSave}
      />
    </>
  );
}