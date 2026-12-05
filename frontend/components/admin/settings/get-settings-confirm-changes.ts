import { previewDocumentNumber, parseDocumentNumberScheme } from "@/lib/document-number-format";
import type { ConfirmChange } from "@/components/modals/confirm-types";
import type { SystemSettingRecord } from "@/lib/types/admin-settings";

const LABEL_BY_NAME: Record<string, string> = {
  app_name: "Application name",
  app_logo: "Application logo",
};

function formatSettingValue(record: SystemSettingRecord): string {
  if (record.type === "json") {
    const scheme = parseDocumentNumberScheme(record.value);
    if (!scheme) return "—";
    return `${scheme.label}: ${previewDocumentNumber(scheme)}`;
  }

  if (record.value == null || record.value === "") return "—";
  return String(record.value);
}

export function getSettingsConfirmChanges(
  baseline: SystemSettingRecord[],
  draft: SystemSettingRecord[],
  changed: SystemSettingRecord[],
): ConfirmChange[] {
  const baselineById = new Map(baseline.map((row) => [row.id, row]));

  return changed.map((row) => {
    const before = baselineById.get(row.id);
    const label =
      LABEL_BY_NAME[row.name] ??
      (row.type === "json" ? parseDocumentNumberScheme(row.value)?.label : null) ??
      row.name;

    return {
      label,
      before: before ? formatSettingValue(before) : "—",
      after: formatSettingValue(row),
    };
  });
}