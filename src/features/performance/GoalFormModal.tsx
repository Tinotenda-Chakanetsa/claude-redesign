import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { performanceService } from "@/services/performance";
import { getErrorMessage } from "@/services/apiClient";
import { usePerformanceRefs } from "./useRefs";
import { GOAL_CATEGORY_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create an employee goal / KPI / OKR. */
export function GoalFormModal({ open, onClose, onSuccess }: Props) {
  const refs = usePerformanceRefs(open);
  const [employee, setEmployee] = useState("");
  const [cycle, setCycle] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("objective");
  const [weight, setWeight] = useState("");
  const [target, setTarget] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setEmployee("");
      setCycle("");
      setTitle("");
      setDescription("");
      setCategory("objective");
      setWeight("");
      setTarget("");
      setDueDate("");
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
        category,
        target,
      };
      if (weight) payload.weight = weight;
      if (dueDate) payload.due_date = dueDate;
      await performanceService.createGoal(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the goal."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New goal"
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
        <Select
          label="Employee"
          placeholder="Select an employee…"
          options={refs.employees}
          value={employee}
          onChange={(e) => setEmployee(e.target.value)}
        />
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Category"
            options={GOAL_CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <Select
            label="Review cycle (optional)"
            placeholder="— None —"
            options={refs.cycles}
            value={cycle}
            onChange={(e) => setCycle(e.target.value)}
          />
          <Input
            label="Weight"
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <Input
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
        <Input
          label="Target"
          placeholder="The measurable outcome"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        />
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
