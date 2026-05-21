/** Display helpers and option lists for the performance module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const TONES: Record<string, Tone> = {
  draft: "neutral",
  active: "info",
  closed: "neutral",
  not_started: "neutral",
  in_progress: "info",
  achieved: "success",
  partially_achieved: "warning",
  not_achieved: "danger",
  cancelled: "neutral",
  submitted: "info",
  acknowledged: "warning",
  completed: "success",
  open: "neutral",
};

export function statusTone(status: string): Tone {
  return TONES[status] ?? "neutral";
}

export const CYCLE_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
];

export const GOAL_CATEGORY_OPTIONS = [
  { value: "objective", label: "Objective" },
  { value: "kpi", label: "KPI" },
  { value: "okr", label: "OKR" },
  { value: "development", label: "Development" },
];

export const REVIEW_TYPE_OPTIONS = [
  { value: "manager", label: "Manager review" },
  { value: "self", label: "Self-assessment" },
  { value: "peer", label: "Peer review" },
];

export const DEV_PLAN_STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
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
