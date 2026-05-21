/** Display helpers for employee enum values. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STATUS_TONES: Record<string, Tone> = {
  active: "success",
  probation: "info",
  on_leave: "warning",
  suspended: "warning",
  notice: "warning",
  terminated: "danger",
  resigned: "danger",
  retired: "neutral",
  archived: "neutral",
};

/** Badge tone for an employment status. */
export function statusTone(status: string): Tone {
  return STATUS_TONES[status] ?? "neutral";
}

/** Turn a snake_case enum value into a human label ("on_leave" -> "On leave"). */
export function humanise(value: string | null | undefined): string {
  if (!value) return "—";
  const text = value.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
