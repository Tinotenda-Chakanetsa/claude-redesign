/** Display helpers and option lists for the recruitment module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STAGE_TONES: Record<string, Tone> = {
  applied: "neutral",
  screening: "info",
  shortlisted: "info",
  interview: "warning",
  reference_check: "warning",
  offer: "info",
  hired: "success",
  rejected: "danger",
};

const STATUS_TONES: Record<string, Tone> = {
  draft: "neutral",
  approved: "success",
  on_hold: "warning",
  closed: "neutral",
  cancelled: "danger",
  open: "success",
  filled: "info",
  pending_approval: "warning",
  sent: "info",
  accepted: "success",
  declined: "danger",
  withdrawn: "neutral",
  scheduled: "info",
  completed: "success",
  no_show: "danger",
};

export function stageTone(stage: string): Tone {
  return STAGE_TONES[stage] ?? "neutral";
}

export function statusTone(status: string): Tone {
  return STATUS_TONES[status] ?? "neutral";
}

/** The ordered candidate pipeline (forward-only moves + reject). */
export const STAGE_OPTIONS = [
  { value: "applied", label: "Applied" },
  { value: "screening", label: "Screening" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interview", label: "Interview" },
  { value: "reference_check", label: "Reference check" },
  { value: "offer", label: "Offer" },
  { value: "hired", label: "Hired" },
  { value: "rejected", label: "Rejected" },
];

export const EMPLOYMENT_TYPE_OPTIONS = [
  { value: "full_time", label: "Full time" },
  { value: "part_time", label: "Part time" },
  { value: "contract", label: "Contract" },
  { value: "temporary", label: "Temporary" },
  { value: "intern", label: "Intern" },
  { value: "consultant", label: "Consultant" },
];

export const POSTING_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "filled", label: "Filled" },
];

export const INTERVIEW_MODE_OPTIONS = [
  { value: "in_person", label: "In person" },
  { value: "video", label: "Video call" },
  { value: "phone", label: "Phone" },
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

/** Format an ISO datetime as "5 Jun 2026, 14:30". */
export function fmtDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
