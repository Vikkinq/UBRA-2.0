export type BillingCycleValue = "monthly" | "yearly";

export function todayDateInputValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateInput(value: string): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function addMonthsAnniversary(start: Date, months: number): Date {
  const day = start.getDate();
  const result = new Date(start.getFullYear(), start.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

function addYearsAnniversary(start: Date, years: number): Date {
  return addMonthsAnniversary(
    new Date(start.getFullYear() + years, start.getMonth(), start.getDate()),
    0,
  );
}

/** Matches backend anniversary billing (month/year no-overflow). */
export function calculatePeriodEnd(
  periodStart: string,
  billingCycle: BillingCycleValue,
  amount: number,
): string | null {
  if (amount <= 0 || !periodStart) {
    return null;
  }

  const start = parseDateInput(periodStart);
  if (!start) return null;

  const end =
    billingCycle === "yearly" ? addYearsAnniversary(start, 1) : addMonthsAnniversary(start, 1);

  const year = end.getFullYear();
  const month = String(end.getMonth() + 1).padStart(2, "0");
  const day = String(end.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatBillingCycleLabel(cycle: BillingCycleValue): string {
  return cycle === "yearly" ? "Annual" : "Monthly";
}