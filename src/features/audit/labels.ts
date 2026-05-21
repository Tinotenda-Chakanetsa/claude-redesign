/** Display helpers and option lists for the audit-log module. */

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const ACTION_TONES: Record<string, Tone> = {
  create: "success",
  update: "info",
  delete: "danger",
  view: "neutral",
  login: "neutral",
  logout: "neutral",
  login_failed: "danger",
  permission_denied: "danger",
  approve: "success",
  reject: "danger",
  export: "info",
  import: "info",
  download: "info",
  upload: "info",
  submit: "info",
  payment: "success",
};

export function actionTone(action: string): Tone {
  return ACTION_TONES[action] ?? "neutral";
}

export const ACTION_OPTIONS = [
  { value: "", label: "All actions" },
  { value: "create", label: "Create" },
  { value: "update", label: "Update" },
  { value: "delete", label: "Delete" },
  { value: "view", label: "View" },
  { value: "login", label: "Login" },
  { value: "logout", label: "Logout" },
  { value: "login_failed", label: "Login failed" },
  { value: "permission_denied", label: "Permission denied" },
  { value: "approve", label: "Approve" },
  { value: "reject", label: "Reject" },
  { value: "export", label: "Export" },
  { value: "import", label: "Import" },
  { value: "download", label: "Download" },
  { value: "upload", label: "Upload" },
  { value: "submit", label: "Submit" },
  { value: "payment", label: "Payment" },
];

/** Turn an action key into a label ("login_failed" -> "Login failed"). */
export function humanise(value: string): string {
  if (!value) return "—";
  const text = value.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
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
