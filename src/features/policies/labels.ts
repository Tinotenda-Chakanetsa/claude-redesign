/** Labels and helpers for the policies module (spec §9.24). */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export const CATEGORY_OPTIONS = [
  { value: "", label: "All categories" },
  { value: "hr_policy", label: "HR policy" },
  { value: "health_safety", label: "Health & safety" },
  { value: "it_acceptable_use", label: "IT / acceptable use" },
  { value: "code_of_conduct", label: "Code of conduct" },
  { value: "privacy", label: "Privacy / data protection" },
  { value: "compliance", label: "Regulatory / compliance" },
  { value: "other", label: "Other" },
];

export const CATEGORY_INPUT_OPTIONS = CATEGORY_OPTIONS.filter(
  (o) => o.value !== "",
);

export const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "acknowledged", label: "Acknowledged" },
];

export function acknowledgedTone(acknowledged: boolean): Tone {
  return acknowledged ? "success" : "warning";
}

export function policyCategoryTone(category: string): Tone {
  switch (category) {
    case "compliance":
    case "privacy":
      return "info";
    case "health_safety":
      return "warning";
    case "code_of_conduct":
      return "success";
    default:
      return "neutral";
  }
}

export function fmtDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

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
