/** Display helpers for the document-management module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STATUS_TONES: Record<string, Tone> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  expired: "danger",
  archived: "neutral",
};

/** Badge tone for a document status. */
export function documentStatusTone(status: string): Tone {
  return STATUS_TONES[status] ?? "neutral";
}

export const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending approval" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "expired", label: "Expired" },
  { value: "archived", label: "Archived" },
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

/** Human-readable file size, e.g. "1.4 MB". */
export function fmtFileSize(bytes: number): string {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
