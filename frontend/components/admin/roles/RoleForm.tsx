"use client";

import { RolePermissionsField } from "@/components/admin/roles/RolePermissionsField";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatAdminRole } from "@/lib/admin-user-format";
import type { AdminRoleFormValues, PermissionCatalogGroups } from "@/lib/types/admin-roles";

type RoleFormProps = {
  mode: "create" | "edit";
  values: AdminRoleFormValues;
  onChange: (values: AdminRoleFormValues) => void;
  catalogGroups: PermissionCatalogGroups;
  nameLocked?: boolean;
  permissionsLocked?: boolean;
  disabled?: boolean;
};

export function RoleForm({
  mode,
  values,
  onChange,
  catalogGroups,
  nameLocked = false,
  permissionsLocked = false,
  disabled = false,
}: RoleFormProps) {
  function patch(partial: Partial<AdminRoleFormValues>) {
    onChange({ ...values, ...partial });
  }

  return (
    <div className="grid max-w-3xl gap-8">
      <div className="grid max-w-xl gap-2">
        <Label htmlFor="role-name">Role name</Label>
        {mode === "edit" && nameLocked ? (
          <p id="role-name" className="text-sm font-medium text-foreground">
            {formatAdminRole(values.name)}
          </p>
        ) : (
          <>
            <Input
              id="role-name"
              value={values.name}
              onChange={(e) => patch({ name: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
              disabled={disabled}
              required
              pattern="[a-z][a-z0-9_]*"
              placeholder="support_agent"
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              Lowercase letters, numbers, and underscores only.
            </p>
          </>
        )}
      </div>

      <RolePermissionsField
        groups={catalogGroups}
        value={values.permissions}
        onChange={(permissions) => patch({ permissions })}
        disabled={disabled}
        permissionsLocked={permissionsLocked}
      />
    </div>
  );
}