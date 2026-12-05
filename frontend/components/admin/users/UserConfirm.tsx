import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import { formatAccountStatus, formatAdminRole } from "@/lib/admin-user-format";
import type { AdminRoleOption, AdminUserFormValues } from "@/lib/types/admin-users";

function display(value: string | null | undefined, fallback = "—") {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function getUserFormSummaryFields(
  values: AdminUserFormValues,
  roleOptions: AdminRoleOption[],
): ConfirmField[] {
  const roleLabel =
    roleOptions.find((r) => r.name === values.role)?.name ?? values.role;

  return [
    { label: "Name", value: values.name },
    { label: "Email", value: values.email },
    { label: "Username", value: display(values.username) },
    { label: "Contact", value: display(values.contact) },
    { label: "Role", value: formatAdminRole(roleLabel) },
    { label: "Password", value: "••••••••" },
  ];
}

export function getUserFormChanges(
  baseline: AdminUserFormValues,
  values: AdminUserFormValues,
): { changes: ConfirmChange[]; unchanged: ConfirmField[] } {
  const pairs: { key: keyof AdminUserFormValues; label: string; mask?: boolean }[] = [
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "username", label: "Username" },
    { key: "contact", label: "Contact" },
    { key: "role", label: "Role" },
    { key: "status", label: "Status" },
  ];

  const changes: ConfirmChange[] = [];
  const unchanged: ConfirmField[] = [];

  for (const { key, label } of pairs) {
    const beforeRaw = baseline[key];
    const afterRaw = values[key];
    const before =
      key === "role"
        ? formatAdminRole(String(beforeRaw))
        : key === "status"
          ? formatAccountStatus(String(beforeRaw))
          : display(String(beforeRaw ?? ""));
    const after =
      key === "role"
        ? formatAdminRole(String(afterRaw))
        : key === "status"
          ? formatAccountStatus(String(afterRaw))
          : display(String(afterRaw ?? ""));

    if (beforeRaw !== afterRaw) {
      changes.push({ label, before, after });
    } else {
      unchanged.push({ label, value: after });
    }
  }

  if (values.password.trim()) {
    changes.push({ label: "Password", before: "(unchanged)", after: "(new password set)" });
  }

  return { changes, unchanged };
}