import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { performanceService } from "@/services/performance";
import { getErrorMessage } from "@/services/apiClient";
import type { Goal } from "@/types";
import { fmtDate, statusTone } from "./labels";

interface Props {
  goal: Goal | null;
  onClose: () => void;
  /** Called after progress is updated. */
  onChanged: () => void;
}

/** Goal detail with a progress control (status follows progress). */
export function GoalModal({ goal, onClose, onChanged }: Props) {
  const [progress, setProgress] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (goal) setProgress(String(goal.progress));
    setError(null);
  }, [goal]);

  async function save() {
    if (!goal) return;
    setError(null);
    const value = Number(progress);
    if (Number.isNaN(value) || value < 0 || value > 100) {
      return setError("Progress must be between 0 and 100.");
    }
    setSaving(true);
    try {
      await performanceService.setGoalProgress(goal.id, value);
      onChanged();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update the progress."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={goal !== null}
      onClose={onClose}
      title={goal ? goal.title : "Goal"}
      description={goal?.employee_name}
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={save}>
            Save progress
          </Button>
        </>
      }
    >
      {goal && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="info">{goal.category_display}</Badge>
            <Badge tone={statusTone(goal.status)}>{goal.status_display}</Badge>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Target</dt>
              <dd className="mt-0.5 text-sm">{goal.target || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Due date</dt>
              <dd className="mt-0.5 text-sm">{fmtDate(goal.due_date)}</dd>
            </div>
          </dl>
          {goal.description && (
            <p className="text-sm text-muted-foreground">{goal.description}</p>
          )}

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${goal.progress}%` }}
            />
          </div>

          <Input
            label="Progress (%)"
            type="number"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
          />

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
