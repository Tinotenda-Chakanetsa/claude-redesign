/** Display helpers and option lists for the time & attendance module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const ATTENDANCE_TONES: Record<string, Tone> = {
  present: "success",
  remote: "info",
  absent: "danger",
  on_leave: "warning",
  holiday: "neutral",
  rest_day: "neutral",
};

const APPROVAL_TONES: Record<string, Tone> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
};

const TIMESHEET_TONES: Record<string, Tone> = {
  draft: "neutral",
  submitted: "info",
  approved: "success",
  rejected: "danger",
  exported: "info",
};

export function attendanceStatusTone(status: string): Tone {
  return ATTENDANCE_TONES[status] ?? "neutral";
}

export function approvalStatusTone(status: string): Tone {
  return APPROVAL_TONES[status] ?? "neutral";
}

export function timesheetStatusTone(status: string): Tone {
  return TIMESHEET_TONES[status] ?? "neutral";
}

export const ATTENDANCE_STATUS_OPTIONS = [
  { value: "present", label: "Present" },
  { value: "remote", label: "Worked remotely" },
  { value: "absent", label: "Absent" },
  { value: "on_leave", label: "On leave" },
  { value: "holiday", label: "Public holiday" },
  { value: "rest_day", label: "Rest day" },
];

export const ATTENDANCE_STATUS_FILTER = [
  { value: "", label: "All statuses" },
  ...ATTENDANCE_STATUS_OPTIONS,
];

export const TIMESHEET_STATUS_FILTER = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "exported", label: "Exported to payroll" },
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

/** Format an ISO datetime as "5 Jun, 14:30". */
export function fmtDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Format a clock time only, e.g. "14:30". */
export function fmtTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Render a minute count as "7h 30m". */
export function fmtMinutes(minutes: number | null | undefined): string {
  const total = minutes ?? 0;
  if (total <= 0) return "—";
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
