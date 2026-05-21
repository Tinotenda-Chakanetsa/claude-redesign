import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { assetsService } from "@/services/assets";
import { getErrorMessage } from "@/services/apiClient";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create an asset category. */
export function CategoryFormModal({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCode("");
      setDescription("");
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
      await assetsService.createCategory({
        name: name.trim(),
        code: code.trim(),
        description,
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
      title="New asset category"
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
        <Input label="Code" value={code} onChange={(e) => setCode(e.target.value)} />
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
