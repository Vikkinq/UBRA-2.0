"use client";

import { previewDocumentNumber, parseDocumentNumberScheme } from "@/lib/document-number-format";
import type { DocumentNumberScheme, SystemSettingRecord } from "@/lib/types/admin-settings";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type DocumentNumberSettingsPanelProps = {
  settings: SystemSettingRecord[];
  onChange: (id: number, scheme: DocumentNumberScheme) => void;
  disabled?: boolean;
};

export function DocumentNumberSettingsPanel({
  settings,
  onChange,
  disabled = false,
}: DocumentNumberSettingsPanelProps) {
  const rows = settings
    .filter((row) => row.type === "json" && row.name.startsWith("doc_no."))
    .sort((a, b) => {
      const aLabel = parseDocumentNumberScheme(a.value)?.label ?? a.name;
      const bLabel = parseDocumentNumberScheme(b.value)?.label ?? b.name;
      return aLabel.localeCompare(bLabel);
    });

  return (
    <div className="grid gap-8">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Document numbers</h2>
        <p className="text-sm text-muted-foreground">
          Configure user, admin, plan, and subscription reference numbers.
        </p>
      </div>

      <div className="grid gap-6">
        {rows.map((row) => {
          const scheme = parseDocumentNumberScheme(row.value);
          if (!scheme) return null;

          function patch(partial: Partial<DocumentNumberScheme>) {
            onChange(row.id, { ...scheme, ...partial });
          }

          const preview = previewDocumentNumber({ ...scheme, prefix: scheme.prefix || "PREFIX" });

          return (
            <section key={row.id} className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">{scheme.label}</h3>
                  <p className="text-xs text-muted-foreground">{row.description}</p>
                </div>
                <p className="rounded-md bg-muted px-2.5 py-1 font-mono text-sm">{preview}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor={`${row.id}-prefix`}>Prefix</Label>
                  <Input
                    id={`${row.id}-prefix`}
                    value={scheme.prefix}
                    onChange={(e) => patch({ prefix: e.target.value.toUpperCase() })}
                    disabled={disabled}
                    placeholder="SUB"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${row.id}-separator`}>Separator</Label>
                  <Select
                    value={scheme.separator === "" ? "__none__" : scheme.separator}
                    onValueChange={(value) => patch({ separator: value === "__none__" ? "" : value })}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`${row.id}-separator`} className="w-full">
                      <SelectValue placeholder="Separator" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="-">Dash (-)</SelectItem>
                      <SelectItem value="_">Underscore (_)</SelectItem>
                      <SelectItem value="__none__">None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${row.id}-padding`}>Sequence digits</Label>
                  <Input
                    id={`${row.id}-padding`}
                    type="number"
                    min={1}
                    max={12}
                    value={scheme.sequence_padding}
                    onChange={(e) => patch({ sequence_padding: Number(e.target.value) || 4 })}
                    disabled={disabled}
                  />
                </div>

                <div className="flex flex-col justify-center gap-4 rounded-lg border border-border/60 bg-muted/20 px-4 py-3">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id={`${row.id}-include-year`}
                      checked={scheme.include_year}
                      disabled={disabled}
                      onCheckedChange={(checked) => patch({ include_year: checked === true })}
                    />
                    <div className="grid gap-0.5">
                      <Label htmlFor={`${row.id}-include-year`} className="font-medium">
                        Include year
                      </Label>
                      <p className="text-xs font-normal text-muted-foreground">
                        Adds the calendar year to the code.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id={`${row.id}-reset-yearly`}
                      checked={scheme.reset_yearly}
                      disabled={disabled}
                      onCheckedChange={(checked) => patch({ reset_yearly: checked === true })}
                    />
                    <div className="grid gap-0.5">
                      <Label htmlFor={`${row.id}-reset-yearly`} className="font-medium">
                        Reset yearly
                      </Label>
                      <p className="text-xs font-normal text-muted-foreground">
                        Sequence restarts each calendar year.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}