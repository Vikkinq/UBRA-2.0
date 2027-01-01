import { parseDocumentNumberScheme } from "@/lib/document-number-format";
import type { DocumentNumberScheme, SystemSettingRecord } from "@/lib/types/admin-settings";

export function settingValueToWire(record: SystemSettingRecord): string | null {
  if (record.type === "json") {
    const scheme = parseDocumentNumberScheme(record.value);
    if (!scheme) return null;
    return JSON.stringify(scheme);
  }

  if (record.value == null) return null;
  return String(record.value);
}

export function isSettingValueEqual(a: SystemSettingRecord, b: SystemSettingRecord): boolean {
  return settingValueToWire(a) === settingValueToWire(b);
}

export function cloneSettingsDraft(records: SystemSettingRecord[]): SystemSettingRecord[] {
  return records.map((record) => ({
    ...record,
    value:
      record.type === "json" && record.value && typeof record.value === "object"
        ? { ...(record.value as DocumentNumberScheme) }
        : record.value,
  }));
}

export function getChangedSettings(
  baseline: SystemSettingRecord[],
  draft: SystemSettingRecord[],
): SystemSettingRecord[] {
  const baselineById = new Map(baseline.map((row) => [row.id, row]));

  return draft.filter((row) => {
    const original = baselineById.get(row.id);
    return original != null && !isSettingValueEqual(original, row);
  });
}