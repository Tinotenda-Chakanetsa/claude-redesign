import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { onboardingService } from "@/services/onboarding";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import { PROGRAMME_TYPE_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Start an onboarding / offboarding programme for an employee. */
export function StartProgrammeModal({ open, onClose, onSuccess }: Props) {
  const [employee, setEmployee] = useState("");
  const [programmeType, setProgrammeType] = useState("onboarding");
  const [template, setTemplate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open,
  });
  const templatesQuery = useQuery({
    queryKey: ["onboarding", "templates"],
    queryFn: () => onboardingService.templates(),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setEmployee("");
      setProgrammeType("onboarding");
      setTemplate("");
      setStartDate("");
      setNotes("");
      setError(null);
    }
  }, [open]);

  // Templates matching the chosen programme type.
  const templateOptions = useMemo(
    () =>
      (templatesQuery.data ?? [])
        .filter((t) => t.programme_type === programmeType && t.is_active)
        .map((t) => ({
          value: t.id,
          label: `${t.name}${t.is_default ? " (default)" : ""}`,
        })),
    [templatesQuery.data, programmeType],
  );

  async function submit() {
    setError(null);
    if (!employee) return setError("Select an employee.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        employee,
        programme_type: programmeType,
        notes,
      };
      if (template) payload.template = template;
      if (startDate) payload.start_date = startDate;
      await onboardingService.startProgramme(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to start the programme."));
    } finally {
      setSaving(false);
    }
  }

  const employeeOptions = (employeesQuery.data?.results ?? []).map((e) => ({
    value: e.id,
    label: `${e.full_name} (${e.employee_number})`,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Start programme"
      description="Tasks are created from the chosen checklist template."
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Start
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="Employee"
          placeholder="Select an employee…"
          options={employeeOptions}
          value={employee}
          onChange={(e) => setEmployee(e.target.value)}
        />
        <Select
          label="Programme type"
          options={PROGRAMME_TYPE_OPTIONS}
          value={programmeType}
          onChange={(e) => {
            setProgrammeType(e.target.value);
            setTemplate("");
          }}
        />
        <Select
          label="Checklist template (optional)"
          placeholder="— Default for this type —"
          options={templateOptions}
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
        />
        <Input
          label="Start date"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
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
