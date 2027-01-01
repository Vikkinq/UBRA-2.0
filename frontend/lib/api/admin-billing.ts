import { api } from "@/lib/api";
import type {
  AdminInvoice,
  AdminInvoicesListResponse,
  AdminPayment,
  AdminPaymentFormValues,
  AdminPaymentsListResponse,
  InvoiceStatusValue,
  InvoiceTypeValue,
  PaymentMethodValue,
} from "@/lib/types/admin-billing";

export type AdminInvoicesListParams = {
  page?: number;
  perPage?: number;
  search?: string;
  status?: InvoiceStatusValue;
  type?: InvoiceTypeValue;
  subscription?: string;
};

export type AdminPaymentsListParams = {
  page?: number;
  perPage?: number;
  search?: string;
  method?: PaymentMethodValue;
  subscription?: string;
};

export async function fetchAdminInvoices(params: AdminInvoicesListParams = {}): Promise<AdminInvoicesListResponse> {
  const { data } = await api.get<AdminInvoicesListResponse>("/admin/invoices", { params });
  return data;
}

export async function fetchAdminInvoice(ulid: string): Promise<AdminInvoice> {
  const { data } = await api.get<{ data: AdminInvoice }>(`/admin/invoices/${ulid}`);
  return data.data;
}

export async function cancelAdminInvoice(ulid: string, notes?: string): Promise<AdminInvoice> {
  const { data } = await api.post<{ data: AdminInvoice }>(`/admin/invoices/${ulid}/cancel`, { notes: notes || undefined });
  return data.data;
}

export async function waiveAdminInvoice(ulid: string, notes?: string): Promise<AdminInvoice> {
  const { data } = await api.post<{ data: AdminInvoice }>(`/admin/invoices/${ulid}/waive`, { notes: notes || undefined });
  return data.data;
}

export async function recordAdminPayment(invoiceUlid: string, values: AdminPaymentFormValues): Promise<AdminPayment> {
  const { data } = await api.post<{ data: AdminPayment }>(`/admin/invoices/${invoiceUlid}/payments`, {
    amount: values.amount,
    method: values.method,
    transaction_no: values.transaction_no || undefined,
    paid_at: values.paid_at || undefined,
    notes: values.notes || undefined,
  });
  return data.data;
}

export async function fetchAdminPayments(params: AdminPaymentsListParams = {}): Promise<AdminPaymentsListResponse> {
  const { data } = await api.get<AdminPaymentsListResponse>("/admin/payments", { params });
  return data;
}
