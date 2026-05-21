/** Display helpers and option lists for the asset-management module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const ASSET_TONES: Record<string, Tone> = {
  available: "success",
  assigned: "info",
  in_repair: "warning",
  lost: "danger",
  retired: "neutral",
};

const ASSIGNMENT_TONES: Record<string, Tone> = {
  issued: "info",
  returned: "success",
  lost: "danger",
};

export function assetStatusTone(status: string): Tone {
  return ASSET_TONES[status] ?? "neutral";
}

export function assignmentStatusTone(status: string): Tone {
  return ASSIGNMENT_TONES[status] ?? "neutral";
}

export const ASSET_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "available", label: "Available" },
  { value: "assigned", label: "Assigned" },
  { value: "in_repair", label: "In repair" },
  { value: "lost", label: "Lost / stolen" },
  { value: "retired", label: "Retired / disposed" },
];

export const ASSIGNMENT_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "issued", label: "Issued" },
  { value: "returned", label: "Returned" },
  { value: "lost", label: "Lost while assigned" },
];

export const CONDITION_OPTIONS = [
  { value: "new", label: "New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
  { value: "damaged", label: "Damaged" },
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
