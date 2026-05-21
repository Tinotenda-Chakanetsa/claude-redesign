import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Textarea";
import { Spinner } from "@/components/ui/Spinner";
import { benefitsService } from "@/services/benefits";
import { getErrorMessage } from "@/services/apiClient";
import { enrolmentActions, enrolmentStatusTone, fmtDate } from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

interface Props {
  enrolmentId: string | null;
  canManage: boolean;
  onClose: () => void;
  /** Called after a lifecycle action changes the enrolment. */
  onChanged: () => void;
}

/** Benefit enrolment detail with its history and lifecycle actions. */
export function EnrolmentModal({
  enrolmentId,
  canManage,
  onClose,
  onChanged,
}: Props) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["benefits", "enrolment", enrolmentId],
    queryFn: () => benefitsService.enrolment(enrolmentId as string),
    enabled: enrolmentId !== null,
  });

  async function act(
    action: "approve" | "decline" | "suspend" | "resume" | "terminate",
    needsNote: boolean,
  ) {
    if (!enrolmentId) return;
    setError(null);
    setBusy(true);
    try {
      await benefitsService.enrolmentAction(
        enrolmentId,
        action,
        needsNote ? note : undefined,
      );
      setNote("");
      queryClient.invalidateQueries({
        queryKey: ["benefits", "enrolment", enrolmentId],
      });
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update the enrolment."));
    } finally {
      setBusy(false);
    }
  }

  const actions = data ? enrolmentActions(data.status) : [];
  const needsNote = actions.some((a) => a.needsNote);

  return (
    <Modal
      open={enrolmentId !== null}
      onClose={onClose}
      title={data ? data.benefit_type_name : "Benefit enrolment"}
      description={data?.employee_name}
      footer={
        <Button type="button" onClick={onClose}>
          Close
        </Button>
      }
    >
      {isLoading || !data ? (
        <div className="flex justify-center py-8">
          <Spinner className="h-6 w-6" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge tone={enrolmentStatusTone(data.status)}>
              {data.status_display}
            </Badge>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Employee" value={data.employee_name} />
            <Field label="Benefit" value={data.benefit_type_name} />
            <Field label="Start date" value={fmtDate(data.start_date)} />
            <Field label="End date" value={fmtDate(data.end_date)} />
            <Field
              label="Employee contribution"
              value={data.employee_contribution}
            />
            <Field
              label="Employer contribution"
              value={data.employer_contribution}
            />
            <Field label="Notes" value={data.notes} />
          </dl>

          {/* History */}
          <div>
            <p className="mb-2 text-sm font-medium">History</p>
            {data.history.length === 0 ? (
              <p className="text-sm text-muted-foreground">No history yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {data.history.map((h) => (
                  <li
                    key={h.id}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm"
                  >
                    <span className="font-medium">{h.event_display}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {h.actor_name ?? "System"} · {fmtDate(h.created_at)}
                    </span>
                    {h.note && (
                      <p className="text-xs text-muted-foreground">{h.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Lifecycle actions */}
          {canManage && actions.length > 0 && (
            <div className="space-y-3 border-t border-border pt-4">
              {needsNote && (
                <Textarea
                  label="Note (for decline / suspend / terminate)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              )}
              <div className="flex flex-wrap gap-2">
                {actions.map((a) => (
                  <Button
                    key={a.action}
                    size="sm"
                    variant={a.danger ? "danger" : "primary"}
                    loading={busy}
                    onClick={() => act(a.action, a.needsNote)}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
