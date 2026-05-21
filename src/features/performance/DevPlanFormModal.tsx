import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { performanceService } from "@/services/performance";
import { getErrorMessage } from "@/services/apiClient";
import { usePerformanceRefs } from "./useRefs";
import { DEV_PLAN_STATUS_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a development plan for an employee. */
export function DevPlanFormModal({ open, onClose, onSuccess }: Props) {
  const refs = usePerformanceRefs(open);
  const [employee, setEmployee] = useState("");
  const [cycle, setCycle] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [actions, setActions] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [status, setStatus] = useState("open");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setEmployee("");
      setCycle("");
      setTitle("");
      setDescription("");
      setActions("");
      setTargetDate("");
      setStatus("open");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!employee) return setError("Select an employee.");
    if (!title.trim()) return setError("A title is required.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        employee,
        cycle: cycle || null,
        title: title.trim(),
        description,
        actions,
        status,
      };
      if (targetDate) payload.target_date = targetDate;
      await performanceService.createDevelopmentPlan(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the development plan."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New development plan"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Create
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Employee"
            placeholder="Select an employee…"
            options={refs.employees}
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          />
          <Select
            label="Review cycle (optional)"
            placeholder="— None —"
            options={refs.cycles}
            value={cycle}
            onChange={(e) => setCycle(e.target.value)}
          />
        </div>
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Textarea
          label="Actions"
          placeholder="Concrete development actions"
          value={actions}
          onChange={(e) => setActions(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Target date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
          <Select
            label="Status"
            options={DEV_PLAN_STATUS_OPTIONS}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />
        </div>
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
