import { api } from "@/lib/api";
import type {
  AdminSubscription,
  AdminSubscriptionsListResponse,
  SubscriptionStatusValue,
} from "@/lib/types/admin-subscriptions";
import type { BillingCycleValue } from "@/lib/subscription-period";

export type AdminSubscriptionsListParams = {
  page?: number;
  perPage?: number;
  search?: string;
  status?: SubscriptionStatusValue;
  planId?: number;
  billingCycle?: BillingCycleValue;
};

export async function fetchAdminSubscriptions(
  params: AdminSubscriptionsListParams = {},
): Promise<AdminSubscriptionsListResponse> {
  const { data } = await api.get<AdminSubscriptionsListResponse>("/admin/subscriptions", { params });
  return data;
}

export async function fetchAdminSubscription(ulid: string): Promise<AdminSubscription> {
  const { data } = await api.get<{ data: AdminSubscription; renewal: AdminSubscription['renewal']; approval: AdminSubscription['approval'] }>(`/admin/subscriptions/${ulid}`);
  return { ...data.data, renewal: data.renewal, approval: data.approval };
}

export async function generateRenewal(ulid: string, expectedStart: string) {
  const { data } = await api.post<{ data: { ulid: string; status: string } }>(
    `/admin/subscriptions/${ulid}/renewal-invoice`,
    { expected_period_start: expectedStart },
  );
  return data.data;
}

export async function approveSubscription(ulid: string) {
  const { data } = await api.post<{ data: AdminSubscription }>(`/admin/subscriptions/${ulid}/approve`);
  return data.data;
}
