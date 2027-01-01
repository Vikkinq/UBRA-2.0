"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarClock,
  FileText,
  Hash,
  Mail,
  Pencil,
  Phone,
  UserRound,
} from "lucide-react";

import { AppDrawer, AppDrawerFact, AppDrawerFacts, AppDrawerSection } from "@/components/AppDrawer";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, formatDateTime } from "@/lib/format";
import { formatAccountStatus, formatAdminRole } from "@/lib/admin-user-format";
import type { AdminUser } from "@/lib/types/admin-users";
import { hasPermission } from "@/lib/has-permission";
import type { AuthUser } from "@/lib/auth";
import { fetchAdminUser } from "@/lib/api/admin-users";
import { getApiErrorMessage } from "@/components/Toast";

type UserQuickViewProps = {
  userUlid: string | null;
  onClose: () => void;
  actor: AuthUser | null;
};

export function UserQuickView({ userUlid, onClose, actor }: UserQuickViewProps) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userUlid === null) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchAdminUser(userUlid)
      .then((data) => {
        if (!cancelled) setUser(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userUlid]);

  const canEdit = hasPermission(actor, "update.users");

  return (
    <AppDrawer
      open={userUlid !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={user?.name ?? "User"}
      subtitle={user?.username ? `@${user.username}` : user?.email}
      avatarLabel={user?.name}
      badge={user ? <StatusBadge status={formatAccountStatus(user.status)} /> : undefined}
      loading={loading}
      footer={
        user && canEdit ? (
          <Link href={`/admin/users/${user.ulid}/edit`} className="block">
            <Button className="w-full gap-2">
              <Pencil className="size-4" />
              Edit user
            </Button>
          </Link>
        ) : undefined
      }
    >
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {user ? (
        <div className="space-y-6">
          <AppDrawerFacts>
            <AppDrawerFact icon={Hash} label="User code">
              {user.user_code}
            </AppDrawerFact>
            <AppDrawerFact icon={Mail} label="Email">
              {user.email}
            </AppDrawerFact>
            <AppDrawerFact icon={UserRound} label="Role">
              {formatAdminRole(user.role)}
            </AppDrawerFact>
            <AppDrawerFact icon={Phone} label="Contact">
              {user.contact || "—"}
            </AppDrawerFact>
          </AppDrawerFacts>

          <AppDrawerSection title="Activity counts">
            <div className="grid grid-cols-3 gap-2">
              <CountCard icon={Briefcase} label="Applications" value={user.counts?.applications ?? 0} />
              <CountCard icon={CalendarClock} label="Interviews" value={user.counts?.interviews ?? 0} />
              <CountCard icon={FileText} label="Documents" value={user.counts?.documents ?? 0} />
            </div>
          </AppDrawerSection>

          <AppDrawerFacts>
            <AppDrawerFact icon={UserRound} label="Joined">
              {formatDate(user.created_at)}
            </AppDrawerFact>
            <AppDrawerFact icon={UserRound} label="Last updated">
              {formatDateTime(user.updated_at)}
            </AppDrawerFact>
          </AppDrawerFacts>
        </div>
      ) : null}
    </AppDrawer>
  );
}

function CountCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Briefcase;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
      <Icon className="mx-auto size-4 text-muted-foreground" />
      <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}