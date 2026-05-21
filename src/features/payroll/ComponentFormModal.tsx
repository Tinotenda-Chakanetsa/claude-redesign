import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { payrollService } from "@/services/payroll";
import { getErrorMessage } from "@/services/apiClient";
import { COMPONENT_TYPE_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a pay component (an allowance / deduction definition). */
export function ComponentFormModal({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [componentType, setComponentType] = useState("allowance");
  const [defaultAmount, setDefaultAmount] = useState("0");
  const [isTaxable, setIsTaxable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCode("");
      setComponentType("allowance");
      setDefaultAmount("0");
      setIsTaxable(true);
      setIsActive(true);
      setDescription("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!name.trim()) return setError("A name is required.");
    if (!code.trim()) return setError("A code is required.");

    setSaving(true);
    try {
      await payrollService.createComponent({
        name: name.trim(),
        code: code.trim(),
        component_type: componentType,
        default_amount: defaultAmount || "0",
        is_taxable: isTaxable,
        is_active: isActive,
        description,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the pay component."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New pay component"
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
          <Select
            label="Type"
            options={COMPONENT_TYPE_OPTIONS}
            value={componentType}
            onChange={(e) => setComponentType(e.target.value)}
          />
          <Input
            label="Default amount"
            type="number"
            value={defaultAmount}
            onChange={(e) => setDefaultAmount(e.target.value)}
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
            checked={isTaxable}
            onChange={(e) => setIsTaxable(e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          Taxable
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
