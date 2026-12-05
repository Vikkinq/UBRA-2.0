import type { DocumentNumberScheme } from "@/lib/types/admin-settings";

type PreviewOptions = {
  year?: number;
  sequence?: number;
};

export function previewDocumentNumber(
  scheme: DocumentNumberScheme,
  options: PreviewOptions = {},
): string {
  const year = options.year ?? new Date().getFullYear();
  const sequence = options.sequence ?? 1;
  const padding = Math.max(1, Math.min(12, scheme.sequence_padding || 4));
  const parts = [scheme.prefix.trim() || "PREFIX"];

  if (scheme.include_year) {
    parts.push(String(year));
  }

  parts.push(String(sequence).padStart(padding, "0"));

  return parts.join(scheme.separator ?? "-");
}

export function parseDocumentNumberScheme(value: unknown): DocumentNumberScheme | null {
  if (value == null || typeof value !== "object") return null;

  const raw = value as Partial<DocumentNumberScheme>;
  if (!raw.entity || !raw.label) return null;

  return {
    entity: String(raw.entity),
    label: String(raw.label),
    prefix: String(raw.prefix ?? ""),
    separator: raw.separator == null ? "-" : String(raw.separator),
    include_year: Boolean(raw.include_year),
    sequence_padding: Number(raw.sequence_padding ?? 4) || 4,
    reset_yearly: raw.reset_yearly !== false,
  };
}