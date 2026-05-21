/** Display helpers and option lists for the payroll module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STATUS_TONES: Record<string, Tone> = {
  draft: "neutral",
  processing: "info",
  approved: "success",
  paid: "success",
  closed: "neutral",
};

export function payrollStatusTone(status: string): Tone {
  return STATUS_TONES[status] ?? "neutral";
}

export const PERIOD_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "processing", label: "Processing" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
  { value: "closed", label: "Closed" },
];

export const COMPONENT_TYPE_OPTIONS = [
  { value: "allowance", label: "Allowance" },
  { value: "deduction", label: "Deduction" },
];

/** Format an ISO date as "5 Jun 2026". */
export function fmtDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Format a decimal-string amount with its currency, e.g. "USD 4,200.00". */
export function fmtMoney(
  amount: string | number | null | undefined,
  currency = "",
): string {
  if (amount == null || amount === "") return "—";
  const n = Number(amount);
  if (Number.isNaN(n)) return String(amount);
  const formatted = n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency ? `${currency} ${formatted}` : formatted;
}
