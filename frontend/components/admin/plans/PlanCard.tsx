"use client";

import Link from "next/link";
import { Pencil, RotateCcw, Trash2 } from "lucide-react";

import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPlanFeatureLine, formatPlanMoney } from "@/lib/plan-format";
import type { AdminPlan } from "@/lib/types/admin-plans";

type PlanCardProps = {
  plan: AdminPlan;
  trashed?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  onDelete?: () => void;
  onRestore?: () => void;
};

export function PlanCard({
  plan,
  trashed = false,
  canUpdate,
  canDelete,
  onDelete,
  onRestore,
}: PlanCardProps) {
  const preview = plan.features.slice(0, 4);
  const remaining = Math.max(plan.features.length - preview.length, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{plan.name}</p>
            <p className="font-mono text-xs text-muted-foreground">{plan.plan_code}</p>
          </div>
          <div className="flex flex-wrap gap-1">
            {plan.is_default ? <StatusBadge status="Default" /> : null}
            <StatusBadge status={plan.is_active ? "Active" : "Inactive"} />
            {!plan.is_public ? <StatusBadge status="Hidden" /> : null}
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div>
          <p className="text-2xl font-semibold tabular-nums">{formatPlanMoney(plan.monthly_amount)}</p>
          <p className="text-sm text-muted-foreground">
            per month · {formatPlanMoney(plan.yearly_amount)} yearly
          </p>
        </div>

        <p className="text-sm text-muted-foreground">
          {plan.trial_days > 0 ? `${plan.trial_days}-day trial` : "No trial period"}
        </p>

        <ul className="space-y-1 text-sm text-foreground">
          {preview.length === 0 ? (
            <li className="text-muted-foreground">No features assigned</li>
          ) : (
            preview.map((feature) => (
              <li key={feature.id} className="truncate">
                {formatPlanFeatureLine(feature)}
              </li>
            ))
          )}
          {remaining > 0 ? <li className="text-muted-foreground">+{remaining} more</li> : null}
        </ul>
      </CardContent>

      <CardFooter className="mt-auto gap-2">
        {!trashed && canUpdate ? (
          <Link href={`/admin/plans/${plan.ulid}/edit`} className="flex-1">
            <Button type="button" variant="outline" size="sm" className="w-full gap-2">
              <Pencil className="size-4" />
              Edit
            </Button>
          </Link>
        ) : null}
        {trashed && canDelete ? (
          <Button type="button" variant="outline" size="sm" className="flex-1 gap-2" onClick={onRestore}>
            <RotateCcw className="size-4" />
            Restore
          </Button>
        ) : null}
        {!trashed && canDelete && !plan.is_default ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="size-4" />
            <span className="sr-only">Delete</span>
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  );
}