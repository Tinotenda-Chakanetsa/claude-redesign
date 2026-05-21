import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { performanceService } from "@/services/performance";
import { getErrorMessage } from "@/services/apiClient";
import { usePerformanceRefs } from "./useRefs";
import { REVIEW_TYPE_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a performance review. */
export function ReviewFormModal({ open, onClose, onSuccess }: Props) {
  const refs = usePerformanceRefs(open);
  const [cycle, setCycle] = useState("");
  const [employee, setEmployee] = useState("");
  const [reviewType, setReviewType] = useState("manager");
  const [rating, setRating] = useState("");
  const [summary, setSummary] = useState("");
  const [strengths, setStrengths] = useState("");
  const [areas, setAreas] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCycle("");
      setEmployee("");
      setReviewType("manager");
      setRating("");
      setSummary("");
      setStrengths("");
      setAreas("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!cycle) return setError("Select a review cycle.");
    if (!employee) return setError("Select an employee.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        cycle,
        employee,
        review_type: reviewType,
        summary,
        strengths,
        areas_for_improvement: areas,
      };
      if (rating) payload.overall_rating = rating;
      await performanceService.createReview(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the review."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New performance review"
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
            label="Review cycle"
            placeholder="Select a cycle…"
            options={refs.cycles}
            value={cycle}
            onChange={(e) => setCycle(e.target.value)}
          />
          <Select
            label="Employee"
            placeholder="Select an employee…"
            options={refs.employees}
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          />
          <Select
            label="Review type"
            options={REVIEW_TYPE_OPTIONS}
            value={reviewType}
            onChange={(e) => setReviewType(e.target.value)}
          />
          <Input
            label="Overall rating (optional)"
            type="number"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          />
        </div>
        <Textarea
          label="Summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        <Textarea
          label="Strengths"
          value={strengths}
          onChange={(e) => setStrengths(e.target.value)}
        />
        <Textarea
          label="Areas for improvement"
          value={areas}
          onChange={(e) => setAreas(e.target.value)}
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
