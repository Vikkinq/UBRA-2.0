"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserSubscriptionFields } from "@/components/admin/users/UserSubscriptionFields";
import type { AdminRoleOption, AdminSubscriptionPlanOption, AdminUserFormValues } from "@/lib/types/admin-users";
import { hasSubscriptionRole } from "@/lib/types/admin-users";
import { formatAdminRole } from "@/lib/admin-user-format";

type UserFormProps = {
  values: AdminUserFormValues;
  onChange: (values: AdminUserFormValues) => void;
  roleOptions: AdminRoleOption[];
  planOptions: AdminSubscriptionPlanOption[];
  mode: "create" | "edit";
  disabled?: boolean;
};

export function UserForm({
  values,
  onChange,
  roleOptions,
  planOptions,
  mode,
  disabled = false,
}: UserFormProps) {
  function patch(partial: Partial<AdminUserFormValues>) {
    onChange({ ...values, ...partial });
  }

  return (
    <div className="grid max-w-2xl gap-6">
      <div className="grid gap-2">
        <Label htmlFor="user-name">Full name</Label>
        <Input
          id="user-name"
          value={values.name}
          onChange={(e) => patch({ name: e.target.value })}
          disabled={disabled}
          required
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="user-email">Email</Label>
          <Input
            id="user-email"
            type="email"
            value={values.email}
            onChange={(e) => patch({ email: e.target.value })}
            disabled={disabled}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="user-username">Username</Label>
          <Input
            id="user-username"
            value={values.username}
            onChange={(e) => patch({ username: e.target.value })}
            disabled={disabled}
            placeholder="Optional"
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="user-contact">Contact</Label>
        <Input
          id="user-contact"
          value={values.contact}
          onChange={(e) => patch({ contact: e.target.value })}
          disabled={disabled}
          placeholder="Phone number"
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="user-role">Role</Label>
          <Select
            value={values.role}
            onValueChange={(role) => patch({ role: role ?? "user" })}
            disabled={disabled}
          >
            <SelectTrigger id="user-role">
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              {roleOptions.map((role) => (
                <SelectItem key={role.id} value={role.name}>
                  {formatAdminRole(role.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {mode === "edit" ? (
          <div className="grid gap-2">
            <Label htmlFor="user-status">Status</Label>
            <Select
              value={values.status}
              onValueChange={(status) => patch({ status: (status as AdminUserFormValues["status"]) ?? "active" })}
              disabled={disabled}
            >
              <SelectTrigger id="user-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      {hasSubscriptionRole(values.role) ? (
        <UserSubscriptionFields
          values={values}
          onChange={onChange}
          planOptions={planOptions}
          showPaymentFields={mode === "create"}
          disabled={disabled}
        />
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="user-password">{mode === "create" ? "Password" : "New password"}</Label>
          <Input
            id="user-password"
            type="password"
            value={values.password}
            onChange={(e) => patch({ password: e.target.value })}
            disabled={disabled}
            required={mode === "create"}
            placeholder={mode === "edit" ? "Leave blank to keep" : undefined}
            autoComplete="new-password"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="user-password-confirm">Confirm password</Label>
          <Input
            id="user-password-confirm"
            type="password"
            value={values.password_confirmation}
            onChange={(e) => patch({ password_confirmation: e.target.value })}
            disabled={disabled}
            required={mode === "create" || values.password.length > 0}
            autoComplete="new-password"
          />
        </div>
      </div>
    </div>
  );
}