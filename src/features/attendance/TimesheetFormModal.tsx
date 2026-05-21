import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { attendanceService } from "@/services/attendance";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";

interface Props {
  open: boolean;
  /** When true, the caller may open a timesheet for any employee. */
  canManage: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Open a timesheet period. Records in the period are linked on submit. */
export function TimesheetFormModal({ open, canManage, onClose, onSuccess }: Props) {
  const [employee, setEmployee] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open && canManage,
  });

  useEffect(() => {
    if (open) {
      setEmployee("");
      setPeriodStart("");
      setPeriodEnd("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!periodStart || !periodEnd) return setError("Select the period dates.");
    if (periodEnd < periodStart) {
      return setError("Period end cannot be before period start.");
    }

    setSaving(true);
    try {
      await attendanceService.createTimesheet({
        employee: canManage ? employee || undefined : undefined,
        period_start: periodStart,
        period_end: periodEnd,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to open the timesheet."));
    } finally {
      setSaving(false);
    }
  }

  const employeeOptions = [
    { value: "", label: "Myself" },
    ...(employeesQuery.data?.results ?? []).map((e) => ({
      value: e.id,
      label: `${e.full_name} (${e.employee_number})`,
    })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Open timesheet"
      description="A timesheet groups a period's attendance records for approval and payroll export."
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Open timesheet
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {canManage && (
          <Select
            label="Employee"
            options={employeeOptions}
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Period start"
            type="date"
            value={periodStart}
            onChange={(e) => setPeriodStart(e.target.value)}
          />
          <Input
            label="Period end"
            type="date"
            value={periodEnd}
            onChange={(e) => setPeriodEnd(e.target.value)}
          />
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
