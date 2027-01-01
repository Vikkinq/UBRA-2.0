import type { InvoiceStatusValue, InvoiceTypeValue, PaymentMethodValue } from "@/lib/types/admin-billing";

export const invoiceStatusLabels: Record<InvoiceStatusValue, string> = {
  pending: "Pending",
  partial: "Partial",
  overdue: "Overdue",
  paid: "Paid",
  waived: "Waived",
  cancelled: "Cancelled",
};

export const invoiceTypeLabels: Record<InvoiceTypeValue, string> = {
  initial: "Initial",
  renewal: "Renewal",
  proration: "Proration",
  one_time: "One-time",
};

export const paymentMethodLabels: Record<PaymentMethodValue, string> = {
  cash: "Cash",
  bank_transfer: "Bank transfer",
  gcash: "GCash",
  maya: "Maya",
  other: "Other",
};

export const paymentMethodOptions = (Object.keys(paymentMethodLabels) as PaymentMethodValue[]).map((value) => ({
  label: paymentMethodLabels[value],
  value,
}));

export function formatInvoiceStatus(status: InvoiceStatusValue): string {
  return invoiceStatusLabels[status] ?? status;
}

export function formatInvoiceType(type: InvoiceTypeValue): string {
  return invoiceTypeLabels[type] ?? type;
}

export function formatPaymentMethod(method: PaymentMethodValue): string {
  return paymentMethodLabels[method] ?? method;
}

export function isInvoiceOpen(status: InvoiceStatusValue): boolean {
  return status === "pending" || status === "partial" || status === "overdue";
}
