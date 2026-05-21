import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { onboardingService } from "@/services/onboarding";
import { getErrorMessage } from "@/services/apiClient";
import { PROGRAMME_TYPE_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a checklist template. */
export function TemplateFormModal({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [programmeType, setProgrammeType] = useState("onboarding");
  const [description, setDescription] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setProgrammeType("onboarding");
      setDescription("");
      setIsDefault(false);
      setIsActive(true);
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!name.trim()) return setError("A name is required.");

    setSaving(true);
    try {
      await onboardingService.createTemplate({
        name: name.trim(),
        programme_type: programmeType,
        description,
        is_default: isDefault,
        is_active: isActive,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the template."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New checklist template"
      description="Add task lines after the template is created."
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
        <Input
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Select
          label="Programme type"
          options={PROGRAMME_TYPE_OPTIONS}
          value={programmeType}
          onChange={(e) => setProgrammeType(e.target.value)}
        />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          Default template for this programme type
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
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
