/** Display helpers and option lists for the learning module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const RECORD_TONES: Record<string, Tone> = {
  assigned: "neutral",
  in_progress: "info",
  completed: "success",
  failed: "danger",
  expired: "warning",
  cancelled: "neutral",
};

export function recordStatusTone(status: string): Tone {
  return RECORD_TONES[status] ?? "neutral";
}

export const COURSE_CATEGORY_OPTIONS = [
  { value: "compliance", label: "Compliance" },
  { value: "technical", label: "Technical" },
  { value: "soft_skills", label: "Soft skills" },
  { value: "leadership", label: "Leadership" },
  { value: "safety", label: "Health & safety" },
  { value: "onboarding", label: "Onboarding" },
  { value: "other", label: "Other" },
];

export const DELIVERY_MODE_OPTIONS = [
  { value: "online", label: "Online / e-learning" },
  { value: "in_person", label: "In person" },
  { value: "blended", label: "Blended" },
  { value: "external", label: "External provider" },
];

export const RECORD_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
  { value: "expired", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
];

export const PROFICIENCY_OPTIONS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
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
