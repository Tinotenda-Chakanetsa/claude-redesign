/** Display helpers and option lists for the benefits module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STATUS_TONES: Record<string, Tone> = {
  pending: "warning",
  active: "success",
  suspended: "warning",
  declined: "danger",
  terminated: "neutral",
};

export function enrolmentStatusTone(status: string): Tone {
  return STATUS_TONES[status] ?? "neutral";
}

export const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending approval" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "declined", label: "Declined" },
  { value: "terminated", label: "Terminated" },
];

export const CATEGORY_OPTIONS = [
  { value: "health", label: "Health / medical" },
  { value: "dental", label: "Dental" },
  { value: "vision", label: "Vision" },
  { value: "life_insurance", label: "Life insurance" },
  { value: "disability", label: "Disability cover" },
  { value: "pension", label: "Pension / retirement" },
  { value: "wellness", label: "Wellness" },
  { value: "transport", label: "Transport" },
  { value: "housing", label: "Housing" },
  { value: "other", label: "Other" },
];

export const CONTRIBUTION_BASIS_OPTIONS = [
  { value: "fixed", label: "Fixed amount per period" },
  { value: "percentage", label: "Percentage of basic salary" },
];

/** Lifecycle actions available for an enrolment in a given status. */
export function enrolmentActions(
  status: string,
): { action: "approve" | "decline" | "suspend" | "resume" | "terminate"; label: string; danger: boolean; needsNote: boolean }[] {
  switch (status) {
    case "pending":
      return [
        { action: "approve", label: "Approve", danger: false, needsNote: false },
        { action: "decline", label: "Decline", danger: true, needsNote: true },
      ];
    case "active":
      return [
        { action: "suspend", label: "Suspend", danger: false, needsNote: true },
        { action: "terminate", label: "Terminate", danger: true, needsNote: true },
      ];
    case "suspended":
      return [
        { action: "resume", label: "Resume", danger: false, needsNote: false },
        { action: "terminate", label: "Terminate", danger: true, needsNote: true },
      ];
    default:
      return [];
  }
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
