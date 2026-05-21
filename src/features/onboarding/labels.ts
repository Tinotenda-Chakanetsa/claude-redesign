/** Display helpers and option lists for the onboarding module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const PROGRAMME_TONES: Record<string, Tone> = {
  not_started: "neutral",
  in_progress: "info",
  completed: "success",
  cancelled: "danger",
};

const TASK_TONES: Record<string, Tone> = {
  pending: "neutral",
  in_progress: "info",
  completed: "success",
  skipped: "neutral",
  blocked: "danger",
};

export function programmeStatusTone(status: string): Tone {
  return PROGRAMME_TONES[status] ?? "neutral";
}

export function taskStatusTone(status: string): Tone {
  return TASK_TONES[status] ?? "neutral";
}

export const PROGRAMME_TYPE_OPTIONS = [
  { value: "onboarding", label: "Onboarding" },
  { value: "offboarding", label: "Offboarding" },
];

export const TASK_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "skipped", label: "Skipped" },
  { value: "blocked", label: "Blocked" },
];

export const OWNER_ROLE_OPTIONS = [
  { value: "hr", label: "HR" },
  { value: "it", label: "IT" },
  { value: "finance", label: "Finance" },
  { value: "manager", label: "Line manager" },
  { value: "employee", label: "Employee" },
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
