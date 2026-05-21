import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { policiesService } from "@/services/policies";
import { getErrorMessage } from "@/services/apiClient";
import type { Policy } from "@/types";
import { CATEGORY_INPUT_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  policy?: Policy | null;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create or edit a policy (catalogue entry). */
export function PolicyFormModal({ open, policy, onClose, onSuccess }: Props) {
  const editing = Boolean(policy);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [category, setCategory] = useState("hr_policy");
  const [description, setDescription] = useState("");
  const [requiresAck, setRequiresAck] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(policy?.title ?? "");
      setCode(policy?.code ?? "");
      setCategory(policy?.category ?? "hr_policy");
      setDescription(policy?.description ?? "");
      setRequiresAck(policy?.requires_acknowledgement ?? true);
      setError(null);
    }
  }, [open, policy]);

  async function submit() {
    setError(null);
    if (!title.trim() || !code.trim()) {
      setError("Title and code are required.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title: title.trim(),
        code: code.trim(),
        category,
        description,
        requires_acknowledgement: requiresAck,
      };
      if (editing && policy) {
        await policiesService.update(policy.id, payload);
      } else {
        await policiesService.create(payload);
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the policy."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit policy" : "New policy"}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            {editing ? "Save changes" : "Create policy"}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Code of Conduct"
        />
        <Input
          label="Code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Unique per organisation (e.g. COC)"
        />
        <Select
          label="Category"
          options={CATEGORY_INPUT_OPTIONS}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={requiresAck}
            onChange={(e) => setRequiresAck(e.target.checked)}
          />
          Requires employee acknowledgement
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </Modal>
  );
}
