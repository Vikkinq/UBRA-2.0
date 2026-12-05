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
  const { data } = await api.get<{ data: AdminSubscription }>(`/admin/subscriptions/${ulid}`);
  return data.data;
}