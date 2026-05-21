import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { learningService } from "@/services/learning";
import { getErrorMessage } from "@/services/apiClient";
import { COURSE_CATEGORY_OPTIONS, DELIVERY_MODE_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a training-catalogue course. */
export function CourseFormModal({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [category, setCategory] = useState("compliance");
  const [deliveryMode, setDeliveryMode] = useState("online");
  const [provider, setProvider] = useState("");
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [passScore, setPassScore] = useState("");
  const [validityMonths, setValidityMonths] = useState("");
  const [isCompliance, setIsCompliance] = useState(false);
  const [providesCert, setProvidesCert] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCode("");
      setCategory("compliance");
      setDeliveryMode("online");
      setProvider("");
      setDuration("");
      setDescription("");
      setPassScore("");
      setValidityMonths("");
      setIsCompliance(false);
      setProvidesCert(false);
      setIsActive(true);
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!name.trim()) return setError("A name is required.");
    if (!code.trim()) return setError("A code is required.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        code: code.trim(),
        category,
        delivery_mode: deliveryMode,
        provider,
        description,
        is_compliance: isCompliance,
        provides_certification: providesCert,
        is_active: isActive,
      };
      if (duration) payload.duration_hours = duration;
      if (passScore) payload.pass_score = Number(passScore);
      if (validityMonths)
        payload.certification_validity_months = Number(validityMonths);
      await learningService.createCourse(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the course."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New training course"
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
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <Input
            label="Provider"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          />
          <Select
            label="Category"
            options={COURSE_CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <Select
            label="Delivery mode"
            options={DELIVERY_MODE_OPTIONS}
            value={deliveryMode}
            onChange={(e) => setDeliveryMode(e.target.value)}
          />
          <Input
            label="Duration (hours)"
            type="number"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
          <Input
            label="Pass score (%)"
            type="number"
            value={passScore}
            onChange={(e) => setPassScore(e.target.value)}
          />
          <Input
            label="Certification validity (months)"
            type="number"
            value={validityMonths}
            onChange={(e) => setValidityMonths(e.target.value)}
          />
        </div>
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isCompliance}
              onChange={(e) => setIsCompliance(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Compliance training
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={providesCert}
              onChange={(e) => setProvidesCert(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Provides certification
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Active
          </label>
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
