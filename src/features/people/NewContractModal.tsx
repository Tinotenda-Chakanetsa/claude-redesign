import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { contractsService } from "@/services/contracts";
import { getErrorMessage } from "@/services/apiClient";

interface Props {
  open: boolean;
  employeeId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const CONTRACT_TYPES = [
  { value: "full_time", label: "Full-time (permanent)" },
  { value: "fixed_term", label: "Fixed-term" },
  { value: "part_time", label: "Part-time" },
  { value: "contractor", label: "Contractor" },
  { value: "internship", label: "Internship" },
];

/** Minimal create-contract form — used inline on the employee detail page. */
export function NewContractModal({
  open,
  employeeId,
  onClose,
  onSuccess,
}: Props) {
  const [contractType, setContractType] = useState("full_time");
  const [reference, setReference] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    if (!startDate) {
      setError("Start date is required.");
      return;
    }
    setBusy(true);
    try {
      await contractsService.create({
        employee: employeeId,
        contract_type: contractType,
        reference: reference || undefined,
        job_title: jobTitle || undefined,
        start_date: startDate,
        end_date: endDate || null,
        notes: notes || undefined,
      });
      onSuccess();
      onClose();
      // Reset for next open.
      setContractType("full_time");
      setReference("");
      setJobTitle("");
      setStartDate("");
      setEndDate("");
      setNotes("");
    } catch (err) {
      setError(getErrorMessage(err, "Could not create the contract."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New contract"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Create contract
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Select
          label="Type"
          options={CONTRACT_TYPES}
          value={contractType}
          onChange={(e) => setContractType(e.target.value)}
        />
        <Input
          label="Reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="e.g. CTR-2026-001 (optional)"
        />
        <Input
          label="Job title snapshot"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          placeholder="Leave blank to use the employee's current job title"
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="End date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </Modal>
  );
}
