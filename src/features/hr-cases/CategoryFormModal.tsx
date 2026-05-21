import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { hrCasesService } from "@/services/hrCases";
import { getErrorMessage } from "@/services/apiClient";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create an HR case category. */
export function CategoryFormModal({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [slaHours, setSlaHours] = useState("48");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCode("");
      setDescription("");
      setSlaHours("48");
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
      await hrCasesService.createCategory({
        name: name.trim(),
        code: code.trim(),
        description,
        default_sla_hours: Number(slaHours) || 0,
        is_active: isActive,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the category."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New case category"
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
            label="Default SLA (hours)"
            type="number"
            value={slaHours}
            onChange={(e) => setSlaHours(e.target.value)}
          />
        </div>
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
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
