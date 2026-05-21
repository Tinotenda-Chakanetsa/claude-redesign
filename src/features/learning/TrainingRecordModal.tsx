import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { learningService } from "@/services/learning";
import { getErrorMessage } from "@/services/apiClient";
import { fmtDate, recordStatusTone } from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

interface Props {
  recordId: string | null;
  canManage: boolean;
  onClose: () => void;
  /** Called after a lifecycle action changes the record. */
  onChanged: () => void;
}

/** Training-record detail with start / complete / cancel actions. */
export function TrainingRecordModal({
  recordId,
  canManage,
  onClose,
  onChanged,
}: Props) {
  const queryClient = useQueryClient();
  const [score, setScore] = useState("");
  const [certificate, setCertificate] = useState("");
  const [completedDate, setCompletedDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: record, isLoading } = useQuery({
    queryKey: ["learning", "record", recordId],
    queryFn: () => learningService.record(recordId as string),
    enabled: recordId !== null,
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["learning", "record", recordId] });
    onChanged();
  }

  async function run(task: Promise<unknown>, fail: string) {
    setError(null);
    setBusy(true);
    try {
      await task;
      refresh();
    } catch (err) {
      setError(getErrorMessage(err, fail));
    } finally {
      setBusy(false);
    }
  }

  function complete() {
    if (!record) return;
    run(
      learningService.completeRecord(record.id, {
        score: score ? Number(score) : undefined,
        certificate_number: certificate || undefined,
        completed_date: completedDate || undefined,
      }),
      "Unable to complete the record.",
    );
  }

  return (
    <Modal
      open={recordId !== null}
      onClose={onClose}
      title={record ? record.course_name : "Training record"}
      description={record?.employee_name}
      footer={
        <Button type="button" onClick={onClose}>
          Close
        </Button>
      }
    >
      {isLoading || !record ? (
        <div className="flex justify-center py-8">
          <Spinner className="h-6 w-6" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge tone={recordStatusTone(record.status)}>
              {record.status_display}
            </Badge>
            {record.status === "completed" && (
              <Badge tone={record.passed ? "success" : "danger"}>
                {record.passed ? "Passed" : "Not passed"}
              </Badge>
            )}
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Course" value={`${record.course_name} (${record.course_code})`} />
            <Field label="Assigned" value={fmtDate(record.assigned_date)} />
            <Field label="Due date" value={fmtDate(record.due_date)} />
            <Field label="Started" value={fmtDate(record.started_at)} />
            <Field label="Completed" value={fmtDate(record.completed_date)} />
            <Field
              label="Score"
              value={record.score != null ? `${record.score}%` : "—"}
            />
            <Field label="Certificate" value={record.certificate_number} />
            <Field
              label="Certificate expiry"
              value={fmtDate(record.certificate_expiry_date)}
            />
          </dl>

          {record.status === "assigned" && (
            <Button
              loading={busy}
              onClick={() =>
                run(
                  learningService.startRecord(record.id),
                  "Unable to start the record.",
                )
              }
            >
              Start training
            </Button>
          )}

          {record.status === "in_progress" && (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm font-medium">Complete training</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Score (%)"
                  type="number"
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                />
                <Input
                  label="Certificate no."
                  value={certificate}
                  onChange={(e) => setCertificate(e.target.value)}
                />
                <Input
                  label="Completed date"
                  type="date"
                  value={completedDate}
                  onChange={(e) => setCompletedDate(e.target.value)}
                />
              </div>
              <Button loading={busy} onClick={complete}>
                Mark complete
              </Button>
            </div>
          )}

          {canManage &&
            (record.status === "assigned" || record.status === "in_progress") && (
              <Button
                variant="outline"
                loading={busy}
                onClick={() =>
                  run(
                    learningService.cancelRecord(record.id),
                    "Unable to cancel the record.",
                  )
                }
              >
                Cancel record
              </Button>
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
