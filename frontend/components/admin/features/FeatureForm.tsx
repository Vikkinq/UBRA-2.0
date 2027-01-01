"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminFeatureFormValues } from "@/lib/types/admin-features";

type FeatureFormProps = {
  values: AdminFeatureFormValues;
  onChange: (values: AdminFeatureFormValues) => void;
  disabled?: boolean;
};

export function FeatureForm({ values, onChange, disabled = false }: FeatureFormProps) {
  function patch(partial: Partial<AdminFeatureFormValues>) {
    onChange({ ...values, ...partial });
  }

  return (
    <div className="grid max-w-2xl gap-6">
      <div className="grid gap-2">
        <Label htmlFor="feature-key">Key</Label>
        <Input
          id="feature-key"
          value={values.key}
          onChange={(e) => patch({ key: e.target.value.toLowerCase().replace(/\s+/g, ".") })}
          disabled={disabled}
          required
          placeholder="applications.max"
          pattern="[a-z][a-z0-9_.]*"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="feature-name">Name</Label>
        <Input
          id="feature-name"
          value={values.name}
          onChange={(e) => patch({ name: e.target.value })}
          disabled={disabled}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="feature-description">Description</Label>
        <Textarea
          id="feature-description"
          value={values.description}
          onChange={(e) => patch({ description: e.target.value })}
          disabled={disabled}
          rows={3}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="feature-group">Group</Label>
          <Input
            id="feature-group"
            value={values.group}
            onChange={(e) => patch({ group: e.target.value })}
            disabled={disabled}
            placeholder="Applications"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="feature-type">Type</Label>
          <Select
            value={values.type}
            onValueChange={(type) => patch({ type: (type as AdminFeatureFormValues["type"]) ?? "recurring" })}
            disabled={disabled}
          >
            <SelectTrigger id="feature-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recurring">Recurring</SelectItem>
              <SelectItem value="non_recurring">Non-recurring</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="feature-price">Add-on price (PHP)</Label>
          <Input
            id="feature-price"
            type="number"
            min={0}
            step="0.01"
            value={values.price}
            onChange={(e) => patch({ price: e.target.value })}
            disabled={disabled}
          />
          <p className="text-xs text-muted-foreground">Leave empty if not sold as add-on.</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="feature-sort">Sort order</Label>
          <Input
            id="feature-sort"
            type="number"
            min={0}
            value={values.sort_order}
            onChange={(e) => patch({ sort_order: Number(e.target.value) })}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={values.is_quantifiable}
            disabled={disabled}
            onCheckedChange={(c) => patch({ is_quantifiable: c === true })}
          />
          Quantifiable (numeric limit on plans)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={values.is_active}
            disabled={disabled}
            onCheckedChange={(c) => patch({ is_active: c === true })}
          />
          Active
        </label>
      </div>
    </div>
  );
}