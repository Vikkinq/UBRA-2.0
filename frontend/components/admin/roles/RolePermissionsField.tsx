"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { PermissionCatalogGroups } from "@/lib/types/admin-roles";
import { cn } from "@/lib/utils";

type RolePermissionsFieldProps = {
  groups: PermissionCatalogGroups;
  value: string[];
  onChange: (permissions: string[]) => void;
  disabled?: boolean;
  permissionsLocked?: boolean;
  lockedHint?: string;
};

function catalogKeys(groups: PermissionCatalogGroups): string[] {
  return Object.values(groups).flatMap((group) => Object.keys(group.permissions));
}

export function RolePermissionsField({
  groups,
  value,
  onChange,
  disabled = false,
  permissionsLocked = false,
  lockedHint = "This role has full access; permissions cannot be changed here.",
}: RolePermissionsFieldProps) {
  const allKeys = catalogKeys(groups);
  const effectiveSelected = permissionsLocked ? allKeys : value;
  const readOnly = disabled || permissionsLocked;

  function togglePermission(key: string, checked: boolean) {
    if (readOnly) return;
    const set = new Set(value);
    if (checked) set.add(key);
    else set.delete(key);
    onChange([...set].sort());
  }

  function toggleModule(moduleKeys: string[], checked: boolean) {
    if (readOnly) return;
    const set = new Set(value);
    for (const key of moduleKeys) {
      if (checked) set.add(key);
      else set.delete(key);
    }
    onChange([...set].sort());
  }

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-base">Permissions</Label>
        <p className="text-sm text-muted-foreground">
          Grant access by module. Changes apply to everyone assigned this role.
        </p>
        {permissionsLocked ? (
          <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">{lockedHint}</p>
        ) : null}
      </div>

      <div className="grid gap-4">
        {Object.entries(groups).map(([moduleKey, group]) => {
          const moduleKeys = Object.keys(group.permissions);
          const allModuleSelected = moduleKeys.every((key) => effectiveSelected.includes(key));
          const someModuleSelected = moduleKeys.some((key) => effectiveSelected.includes(key));

          return (
            <section
              key={moduleKey}
              className="rounded-xl border border-border bg-muted/30 p-4 shadow-sm"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">{group.label}</h3>
                {!readOnly ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs font-medium text-primary hover:underline"
                      onClick={() => toggleModule(moduleKeys, true)}
                    >
                      Select all
                    </button>
                    <span className="text-muted-foreground">·</span>
                    <button
                      type="button"
                      className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                      onClick={() => toggleModule(moduleKeys, false)}
                    >
                      Clear
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="mb-3 flex items-center gap-2 border-b border-border/60 pb-3">
                <Checkbox
                  id={`module-${moduleKey}`}
                  checked={allModuleSelected}
                  disabled={readOnly}
                  className={cn(!allModuleSelected && someModuleSelected && "opacity-70")}
                  onCheckedChange={() => toggleModule(moduleKeys, !allModuleSelected)}
                  aria-label={`Toggle all ${group.label} permissions`}
                />
                <Label htmlFor={`module-${moduleKey}`} className="cursor-pointer text-sm font-medium">
                  Module access
                </Label>
              </div>

              <ul className="grid gap-3 sm:grid-cols-2">
                {Object.entries(group.permissions).map(([permKey, description]) => {
                  const checked = effectiveSelected.includes(permKey);

                  return (
                    <li key={permKey} className="flex items-start gap-2">
                      <Checkbox
                        id={permKey}
                        checked={checked}
                        disabled={readOnly}
                        onCheckedChange={(next) => togglePermission(permKey, next === true)}
                        className="mt-0.5"
                      />
                      <Label htmlFor={permKey} className={cn("cursor-pointer space-y-0.5", readOnly && "cursor-default")}>
                        <span className="block text-sm font-medium leading-tight">{permKey}</span>
                        <span className="block text-xs text-muted-foreground">{description}</span>
                      </Label>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}