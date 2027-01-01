export type BillingCycleValue = "monthly" | "yearly";

export function todayDateInputValue(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Manila" }).format(new Date());
}

// Laravel returns local calendar dates and ISO timestamps with the billing offset.
export function formatBillingDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value.slice(0, 10)).toLocaleDateString("en-US", {
    timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
  });
}

export function formatBillingDateTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short",
  });
}

export function parseDateInput(value: string): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function addMonthsAnniversary(start: Date, months: number, anchorDay: number): Date {
  const result = new Date(start.getFullYear(), start.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(anchorDay, lastDay));
  return result;
}

function addYearsAnniversary(start: Date, years: number, anchorMonth: number, anchorDay: number): Date {
  const result = new Date(start.getFullYear() + years, anchorMonth, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(anchorDay, lastDay));
  return result;
}

/** Matches backend anniversary billing (month/year no-overflow). */
export function calculatePeriodEnd(
  periodStart: string,
  billingCycle: BillingCycleValue,
  amount: number,
  billingAnchorDate: string | null = null,
): string | null {
  if (amount <= 0 || !periodStart) {
    return null;
  }

  const start = parseDateInput(periodStart);
  if (!start) return null;
  const anchor = parseDateInput(billingAnchorDate || periodStart);
  if (!anchor) return null;

  const end =
    billingCycle === "yearly"
      ? addYearsAnniversary(start, 1, anchor.getMonth(), anchor.getDate())
      : addMonthsAnniversary(start, 1, anchor.getDate());

  const year = end.getFullYear();
  const month = String(end.getMonth() + 1).padStart(2, "0");
  const day = String(end.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getBillingAnchorDateForPreview(
  periodStarts: string,
  originalPeriodStarts: string | null,
  billingAnchorDate: string | null,
): string | null {
  if (!periodStarts) return null;
  if (periodStarts !== originalPeriodStarts) return periodStarts;
  return billingAnchorDate || periodStarts;
}

export function formatBillingCycleLabel(cycle: BillingCycleValue): string {
  return cycle === "yearly" ? "Annual" : "Monthly";
}
