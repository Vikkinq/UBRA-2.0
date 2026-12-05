import type { ConfirmChange, ConfirmField } from "@/components/modals/confirm-types";
import { formatAdminRole } from "@/lib/admin-user-format";
import type { AdminRoleFormValues, PermissionCatalogGroups } from "@/lib/types/admin-roles";

function summarizePermissions(permissions: string[], groups: PermissionCatalogGroups): string {
  if (permissions.length === 0) {
    return "None";
  }

  const byModule: string[] = [];

  for (const [, group] of Object.entries(groups)) {
    const moduleKeys = Object.keys(group.permissions);
    const count = moduleKeys.filter((key) => permissions.includes(key)).length;
    if (count > 0) {
      byModule.push(`${group.label} (${count}/${moduleKeys.length})`);
    }
  }

  const summary = byModule.length > 0 ? byModule.join(", ") : `${permissions.length} permission(s)`;

  return `${permissions.length} total — ${summary}`;
}

function permissionsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((value, index) => value === sortedB[index]);
}

export function getRoleFormSummaryFields(
  values: AdminRoleFormValues,
  groups: PermissionCatalogGroups,
  options?: { permissionsLocked?: boolean },
): ConfirmField[] {
  const permissions = options?.permissionsLocked
    ? Object.values(groups).flatMap((g) => Object.keys(g.permissions))
    : values.permissions;

  return [
    { label: "Role name", value: formatAdminRole(values.name) },
    { label: "Permissions", value: summarizePermissions(permissions, groups) },
  ];
}

export function getRoleFormChanges(
  baseline: AdminRoleFormValues,
  values: AdminRoleFormValues,
  groups: PermissionCatalogGroups,
  options?: { nameLocked?: boolean; permissionsLocked?: boolean },
): { changes: ConfirmChange[]; unchanged: ConfirmField[] } {
  const changes: ConfirmChange[] = [];
  const unchanged: ConfirmField[] = [];

  if (!options?.nameLocked && baseline.name !== values.name) {
    changes.push({
      label: "Role name",
      before: formatAdminRole(baseline.name),
      after: formatAdminRole(values.name),
    });
  } else if (!options?.nameLocked) {
    unchanged.push({ label: "Role name", value: formatAdminRole(values.name) });
  }

  if (!options?.permissionsLocked && !permissionsEqual(baseline.permissions, values.permissions)) {
    changes.push({
      label: "Permissions",
      before: summarizePermissions(baseline.permissions, groups),
      after: summarizePermissions(values.permissions, groups),
    });
  } else if (!options?.permissionsLocked) {
    unchanged.push({
      label: "Permissions",
      value: summarizePermissions(values.permissions, groups),
    });
  }

  return { changes, unchanged };
}