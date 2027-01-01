import type { BillingCycleValue } from "@/lib/subscription-period";
import type { SubscriptionStatusValue } from "@/lib/types/admin-subscriptions";
import type { PaginationMeta } from "@/lib/types/job-applications";

export type InvoiceStatusValue = "pending" | "partial" | "overdue" | "paid" | "waived" | "cancelled";

export type InvoiceTypeValue = "initial" | "renewal" | "proration" | "one_time";

export type PaymentMethodValue = "cash" | "bank_transfer" | "gcash" | "maya" | "other";

export type AdminBillingUser = {
  ulid: string;
  user_code: string;
  name: string;
  email: string;
};

export type AdminBillingActor = {
  ulid: string;
  name: string;
};

export type AdminPayment = {
  ulid: string;
  payment_code: string;
  amount: string;
  method: PaymentMethodValue;
  transaction_no: string | null;
  paid_at: string | null;
  notes: string | null;
  invoice?: { ulid: string; invoice_code: string };
  user?: AdminBillingUser | null;
  recorded_by?: AdminBillingActor | null;
  created_at: string | null;
};

export type AdminInvoice = {
  ulid: string;
  invoice_code: string;
  type: InvoiceTypeValue;
  status: InvoiceStatusValue;
  billing_cycle: BillingCycleValue;
  period_starts: string | null;
  period_ends: string | null;
  recurring?: string;
  adjustments?: UpgradeAdjustment[];
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  amount_paid: string;
  balance: string;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  cancelled_at: string | null;
  notes: string | null;
  user?: AdminBillingUser | null;
  plan?: { ulid: string; name: string; slug: string } | null;
  subscription?: { ulid: string; subscription_code: string; status: SubscriptionStatusValue } | null;
  recorded_by?: AdminBillingActor | null;
  payments?: AdminPayment[];
  created_at: string | null;
  updated_at: string | null;
};

export type AdminInvoicesListResponse = {
  data: AdminInvoice[];
  meta: PaginationMeta;
};

export type AdminPaymentsListResponse = {
  data: AdminPayment[];
  meta: PaginationMeta;
};

export type AdminPaymentFormValues = {
  amount: string;
  method: PaymentMethodValue;
  transaction_no: string;
  paid_at: string;
  notes: string;
};

export type UpgradeAdjustment = {
  effective_on: string;
  from_amount: string;
  to_amount: string;
  amount: string;
};
