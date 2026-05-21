import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { benefitsService } from "@/services/benefits";
import { getErrorMessage } from "@/services/apiClient";
import { CATEGORY_OPTIONS, CONTRIBUTION_BASIS_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a benefit type (the configurable catalogue). */
export function BenefitTypeFormModal({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [category, setCategory] = useState("health");
  const [provider, setProvider] = useState("");
  const [basis, setBasis] = useState("fixed");
  const [employeeContribution, setEmployeeContribution] = useState("0");
  const [employerContribution, setEmployerContribution] = useState("0");
  const [minMonths, setMinMonths] = useState("0");
  const [description, setDescription] = useState("");
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [coversDependants, setCoversDependants] = useState(false);
  const [isTaxable, setIsTaxable] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCode("");
      setCategory("health");
      setProvider("");
      setBasis("fixed");
      setEmployeeContribution("0");
      setEmployerContribution("0");
      setMinMonths("0");
      setDescription("");
      setRequiresApproval(true);
      setCoversDependants(false);
      setIsTaxable(false);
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
      await benefitsService.createType({
        name: name.trim(),
        code: code.trim(),
        category,
        provider,
        contribution_basis: basis,
        employee_contribution: employeeContribution || "0",
        employer_contribution: employerContribution || "0",
        eligibility_min_months: Number(minMonths) || 0,
        description,
        requires_approval: requiresApproval,
        covers_dependants: coversDependants,
        is_taxable: isTaxable,
        is_active: isActive,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the benefit type."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New benefit type"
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
            label="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <Input
            label="Provider"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          />
          <Select
            label="Contribution basis"
            options={CONTRIBUTION_BASIS_OPTIONS}
            value={basis}
            onChange={(e) => setBasis(e.target.value)}
          />
          <Input
            label="Employee contribution"
            type="number"
            value={employeeContribution}
            onChange={(e) => setEmployeeContribution(e.target.value)}
          />
          <Input
            label="Employer contribution"
            type="number"
            value={employerContribution}
            onChange={(e) => setEmployerContribution(e.target.value)}
          />
          <Input
            label="Eligibility (min. months)"
            type="number"
            value={minMonths}
            onChange={(e) => setMinMonths(e.target.value)}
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
              checked={requiresApproval}
              onChange={(e) => setRequiresApproval(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Requires approval
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={coversDependants}
              onChange={(e) => setCoversDependants(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            Covers dependants
          </label>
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
