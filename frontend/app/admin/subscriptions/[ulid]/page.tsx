"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Inbox, Pencil } from "lucide-react";

import { useAdminBreadcrumbTrail } from "@/components/admin/AdminBreadcrumbContext";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SubscriptionBillingHistory } from "@/components/admin/subscriptions/SubscriptionBillingHistory";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { SkeletonReveal } from "@/components/SkeletonReveal";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getApiErrorMessage } from "@/components/Toast";
import { fetchAdminSubscription } from "@/lib/api/admin-subscriptions";
import { formatDate, formatDateTime, getInitials } from "@/lib/format";
import { hasPermission } from "@/lib/has-permission";
import { useUser } from "@/lib/session";
import {
  formatSubscriptionAmount,
  formatSubscriptionBillingCycle,
  subscriptionStatusBadgeLabel,
} from "@/lib/subscription-format";
import type { AdminSubscription } from "@/lib/types/admin-subscriptions";

export default function AdminSubscriptionShowPage() {
  const params = useParams<{ ulid: string }>();
  const subscriptionUlid = params.ulid;

  const actor = useUser();
  const [subscription, setSubscription] = useState<AdminSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!subscriptionUlid) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    fetchAdminSubscription(subscriptionUlid)
      .then(setSubscription)
      .catch((err) => {
        const message = getApiErrorMessage(err);
        if (message.toLowerCase().includes("not found") || err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setError(message);
        }
      })
      .finally(() => setLoading(false));
  }, [subscriptionUlid]);

  const canUpdateUser = hasPermission(actor, "update.users");
  const canViewInvoices = hasPermission(actor, "view.billings");
  const canViewPayments = hasPermission(actor, "view.payments");

  const breadcrumbTrail = useMemo(() => {
    if (notFound) {
      return [
        { label: "Subscriptions", href: "/admin/subscriptions" },
        { label: "Details" },
      ];
    }

    if (subscription) {
      return [
        { label: "Subscriptions", href: "/admin/subscriptions" },
        {
          label: subscription.subscription_code,
          href: `/admin/subscriptions/${subscription.ulid}`,
        },
        { label: "Details" },
      ];
    }

    if (loading) {
      return [
        { label: "Subscriptions", href: "/admin/subscriptions" },
        { label: "…" },
        { label: "Details" },
      ];
    }

    return [
      { label: "Subscriptions", href: "/admin/subscriptions" },
      { label: "Details" },
    ];
  }, [subscription, loading, notFound]);

  useAdminBreadcrumbTrail(breadcrumbTrail);

  if (notFound) {
    return (
      <EmptyState
        icon={Inbox}
        title="Subscription not found"
        description="This subscription may have been removed or the link is invalid."
        action={
          <Link href="/admin/subscriptions">
            <Button variant="outline">Back to subscriptions</Button>
          </Link>
        }
      />
    );
  }

  if (!loading && (error || !subscription)) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Subscription" description="Could not load this subscription." />
        <p className="text-sm text-destructive" role="alert">
          {error ?? "Unknown error"}
        </p>
        <Link href="/admin/subscriptions">
          <Button variant="outline">Back to subscriptions</Button>
        </Link>
      </div>
    );
  }

  return (
    <SkeletonReveal
      loading={loading}
      skeleton={<SkeletonLoader variant="detail" layout="page" />}
    >
      {subscription ? (
      <div className="space-y-6">
        <AdminPageHeader
          title={subscription.subscription_code}
          description="Subscription details and billing period."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/subscriptions">
              <Button variant="outline">Back to list</Button>
            </Link>
            {canUpdateUser && subscription.user ? (
              <Link href={`/admin/users/${subscription.user.ulid}/edit`}>
                <Button className="gap-2">
                  <Pencil className="size-4" />
                  Edit via user
                </Button>
              </Link>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Billing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <DetailGrid>
              <DetailItem label="Status">
                <StatusBadge status={subscriptionStatusBadgeLabel(subscription.status)} />
              </DetailItem>
              <DetailItem label="Plan">{subscription.plan?.name ?? "—"}</DetailItem>
              <DetailItem label="Frequency">
                {formatSubscriptionBillingCycle(subscription.billing_cycle)}
              </DetailItem>
              <DetailItem label="Amount">{formatSubscriptionAmount(subscription.amount)}</DetailItem>
              <DetailItem label="Period start">{formatDate(subscription.period_starts)}</DetailItem>
              <DetailItem label="Period end">
                {subscription.period_ends ? formatDate(subscription.period_ends) : "No expiry"}
              </DetailItem>
              <DetailItem label="Trial ends">
                {subscription.trial_ends_at ? formatDateTime(subscription.trial_ends_at) : "—"}
              </DetailItem>
              <DetailItem label="Cancelled at">
                {subscription.cancelled_at ? formatDateTime(subscription.cancelled_at) : "—"}
              </DetailItem>
            </DetailGrid>

            {canViewInvoices || canViewPayments ? (
              <>
                <Separator />
                <SubscriptionBillingHistory
                  subscriptionUlid={subscription.ulid}
                  canViewInvoices={canViewInvoices}
                  canViewPayments={canViewPayments}
                />
              </>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {subscription.user ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 rounded-lg">
                    <AvatarFallback className="rounded-lg text-sm">
                      {getInitials(subscription.user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{subscription.user.name}</p>
                    <p className="truncate text-sm text-muted-foreground">{subscription.user.email}</p>
                  </div>
                </div>
                <DetailGrid>
                  <DetailItem label="User code">
                    <code className="text-xs">{subscription.user.user_code}</code>
                  </DetailItem>
                </DetailGrid>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No user linked.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Record</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailGrid>
            <DetailItem label="Created">{formatDateTime(subscription.created_at)}</DetailItem>
            <DetailItem label="Last updated">{formatDateTime(subscription.updated_at)}</DetailItem>
          </DetailGrid>
        </CardContent>
      </Card>
      </div>
      ) : null}
    </SkeletonReveal>
  );
}

function DetailGrid({ children }: { children: ReactNode }) {
  return <dl className="grid gap-4 sm:grid-cols-2">{children}</dl>;
}

function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{children}</dd>
    </div>
  );
}