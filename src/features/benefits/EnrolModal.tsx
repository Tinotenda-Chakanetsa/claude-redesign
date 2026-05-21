import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { benefitsService } from "@/services/benefits";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";

interface Props {
  open: boolean;
  /** When true, a manager may pick which employee to enrol. */
  canManage: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Enrol an employee in a benefit. */
export function EnrolModal({ open, canManage, onClose, onSuccess }: Props) {
  const [employee, setEmployee] = useState("");
  const [benefitType, setBenefitType] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const typesQuery = useQuery({
    queryKey: ["benefits", "type-options"],
    queryFn: () => benefitsService.typeOptions(),
    enabled: open,
  });
  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open && canManage,
  });

  useEffect(() => {
    if (open) {
      setEmployee("");
      setBenefitType("");
      setNotes("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!benefitType) return setError("Select a benefit.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        benefit_type: benefitType,
        notes,
      };
      if (canManage && employee) payload.employee = employee;
      await benefitsService.enrol(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the enrolment."));
    } finally {
      setSaving(false);
    }
  }

  const typeOptions = (typesQuery.data ?? []).map((t) => ({
    value: t.id,
    label: `${t.name} (${t.category_display})`,
  }));
  const employeeOptions = (employeesQuery.data?.results ?? []).map((e) => ({
    value: e.id,
    label: `${e.full_name} (${e.employee_number})`,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enrol in a benefit"
      description="Eligibility and contributions are resolved automatically."
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Enrol
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {canManage && (
          <Select
            label="Employee"
            placeholder="— Myself —"
            options={employeeOptions}
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          />
        )}
        <Select
          label="Benefit"
          placeholder="Select a benefit…"
          options={typeOptions}
          value={benefitType}
          onChange={(e) => setBenefitType(e.target.value)}
        />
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
