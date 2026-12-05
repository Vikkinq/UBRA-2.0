import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import type { AdminFeatureFormValues } from "@/lib/types/admin-features";

function display(value: string | number | boolean) {
  return String(value);
}

function typeLabel(type: AdminFeatureFormValues["type"]) {
  return type === "recurring" ? "Recurring" : "Non-recurring";
}

export function getFeatureFormSummaryFields(values: AdminFeatureFormValues): ConfirmField[] {
  return [
    { label: "Key", value: values.key },
    { label: "Name", value: values.name },
    { label: "Group", value: values.group.trim() || "—" },
    { label: "Type", value: typeLabel(values.type) },
    { label: "Quantifiable", value: values.is_quantifiable ? "Yes" : "No" },
    { label: "Price", value: values.price.trim() ? `₱${values.price}` : "—" },
    { label: "Active", value: values.is_active ? "Yes" : "No" },
  ];
}

export function getFeatureFormChanges(
  baseline: AdminFeatureFormValues,
  values: AdminFeatureFormValues,
): { changes: ConfirmChange[]; unchanged: ConfirmField[] } {
  const pairs: { key: keyof AdminFeatureFormValues; label: string; format?: (v: unknown) => string }[] = [
    { key: "key", label: "Key" },
    { key: "name", label: "Name" },
    { key: "description", label: "Description" },
    { key: "group", label: "Group" },
    { key: "type", label: "Type", format: (v) => typeLabel(v as AdminFeatureFormValues["type"]) },
    { key: "is_quantifiable", label: "Quantifiable", format: (v) => (v ? "Yes" : "No") },
    { key: "price", label: "Price", format: (v) => (String(v).trim() ? `₱${v}` : "—") },
    { key: "sort_order", label: "Sort order", format: (v) => display(v as number) },
    { key: "is_active", label: "Active", format: (v) => (v ? "Yes" : "No") },
  ];

  const changes: ConfirmChange[] = [];
  const unchanged: ConfirmField[] = [];

  for (const { key, label, format } of pairs) {
    const beforeRaw = baseline[key];
    const afterRaw = values[key];
    const before = format ? format(beforeRaw) : display(beforeRaw);
    const after = format ? format(afterRaw) : display(afterRaw);

    if (beforeRaw !== afterRaw) {
      changes.push({ label, before: before || "—", after: after || "—" });
    } else {
      unchanged.push({ label, value: after || "—" });
    }
  }

  return { changes, unchanged };
}