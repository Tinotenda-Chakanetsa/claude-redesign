import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { payrollService } from "@/services/payroll";
import { getErrorMessage } from "@/services/apiClient";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a payroll period (a pay run). */
export function PeriodFormModal({ open, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [payDate, setPayDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setCode("");
      setStartDate("");
      setEndDate("");
      setPayDate("");
      setNotes("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!name.trim()) return setError("A name is required.");
    if (!code.trim()) return setError("A code is required.");
    if (!startDate || !endDate) return setError("Start and end dates are required.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        code: code.trim(),
        start_date: startDate,
        end_date: endDate,
        notes,
      };
      if (payDate) payload.pay_date = payDate;
      await payrollService.createPeriod(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the period."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New payroll period"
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
        <Input
          label="Code"
          placeholder="e.g. 2026-06"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-3">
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
          <Input
            label="Pay date"
            type="date"
            value={payDate}
            onChange={(e) => setPayDate(e.target.value)}
          />
        </div>
        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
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
