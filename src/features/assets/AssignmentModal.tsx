import { useEffect, useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { assetsService } from "@/services/assets";
import { getErrorMessage } from "@/services/apiClient";
import type { AssetAssignment } from "@/types";
import { CONDITION_OPTIONS, assignmentStatusTone, fmtDate } from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

interface Props {
  assignment: AssetAssignment | null;
  canManage: boolean;
  onClose: () => void;
  /** Called after a return / report-lost action. */
  onChanged: () => void;
}

/** Asset-assignment detail with the return / report-lost actions. */
export function AssignmentModal({
  assignment,
  canManage,
  onClose,
  onChanged,
}: Props) {
  const [mode, setMode] = useState<"view" | "return" | "lost">("view");
  const [condition, setCondition] = useState("good");
  const [returnedDate, setReturnedDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode("view");
    setCondition("good");
    setReturnedDate("");
    setNotes("");
    setError(null);
  }, [assignment]);

  async function run(task: Promise<unknown>, fail: string) {
    setError(null);
    setBusy(true);
    try {
      await task;
      onChanged();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, fail));
    } finally {
      setBusy(false);
    }
  }

  const a = assignment;
  const isIssued = a?.status === "issued";

  return (
    <Modal
      open={a !== null}
      onClose={onClose}
      title={a ? a.asset_name : "Asset assignment"}
      description={a ? `Tag ${a.asset_tag} · ${a.employee_name}` : undefined}
      footer={
        <Button type="button" onClick={onClose}>
          Close
        </Button>
      }
    >
      {a && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge tone={assignmentStatusTone(a.status)}>{a.status_display}</Badge>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Asset" value={`${a.asset_name} (${a.asset_tag})`} />
            <Field label="Employee" value={a.employee_name} />
            <Field label="Issued date" value={fmtDate(a.issued_date)} />
            <Field label="Issue condition" value={a.issue_condition} />
            <Field label="Due return" value={fmtDate(a.due_return_date)} />
            <Field label="Returned date" value={fmtDate(a.returned_date)} />
            <Field label="Return condition" value={a.return_condition} />
            <Field label="Notes" value={a.notes} />
          </dl>

          {canManage && isIssued && mode === "view" && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button size="sm" onClick={() => setMode("return")}>
                Record return
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => setMode("lost")}
              >
                Report lost
              </Button>
            </div>
          )}

          {mode === "return" && (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm font-medium">Record return</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Return condition"
                  options={CONDITION_OPTIONS}
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                />
                <Input
                  label="Returned date"
                  type="date"
                  value={returnedDate}
                  onChange={(e) => setReturnedDate(e.target.value)}
                />
              </div>
              <Textarea
                label="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button
                loading={busy}
                onClick={() =>
                  run(
                    assetsService.returnAsset(a.id, {
                      return_condition: condition,
                      returned_date: returnedDate || undefined,
                      notes: notes || undefined,
                    }),
                    "Unable to record the return.",
                  )
                }
              >
                Confirm return
              </Button>
            </div>
          )}

          {mode === "lost" && (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm font-medium">Report lost</p>
              <Textarea
                label="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button
                variant="danger"
                loading={busy}
                onClick={() =>
                  run(
                    assetsService.reportLost(a.id, notes || undefined),
                    "Unable to report the asset lost.",
                  )
                }
              >
                Confirm lost
              </Button>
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
