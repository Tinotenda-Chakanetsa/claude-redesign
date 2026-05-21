/** Display helpers for the leave module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STATUS_TONES: Record<string, Tone> = {
  draft: "neutral",
  pending: "warning",
  approved: "success",
  rejected: "danger",
  cancelled: "neutral",
  withdrawn: "neutral",
};

const APPROVAL_TONES: Record<string, Tone> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  skipped: "neutral",
};

/** Badge tone for a leave-request status. */
export function leaveStatusTone(status: string): Tone {
  return STATUS_TONES[status] ?? "neutral";
}

/** Badge tone for an approval-stage status. */
export function approvalTone(status: string): Tone {
  return APPROVAL_TONES[status] ?? "neutral";
}

export const PORTION_OPTIONS = [
  { value: "full", label: "Full day" },
  { value: "first_half", label: "First half (morning)" },
  { value: "second_half", label: "Second half (afternoon)" },
];

const PORTION_LABELS: Record<string, string> = Object.fromEntries(
  PORTION_OPTIONS.map((o) => [o.value, o.label]),
);

export function portionLabel(value: string): string {
  return PORTION_LABELS[value] ?? value;
}

/** Format an ISO date as "5 Jun 2026". */
export function fmtDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
