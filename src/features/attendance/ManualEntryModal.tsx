import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { attendanceService } from "@/services/attendance";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import { ATTENDANCE_STATUS_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  /** When true, the caller may log an entry for any employee. */
  canManage: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Record a manual attendance entry (a forgotten clock-in, a leave day …). */
export function ManualEntryModal({ open, canManage, onClose, onSuccess }: Props) {
  const [employee, setEmployee] = useState("");
  const [workDate, setWorkDate] = useState("");
  const [shift, setShift] = useState("");
  const [status, setStatus] = useState("present");
  const [clockIn, setClockIn] = useState("");
  const [clockOut, setClockOut] = useState("");
  const [breakMinutes, setBreakMinutes] = useState("0");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open && canManage,
  });
  const shiftsQuery = useQuery({
    queryKey: ["attendance", "shift-options"],
    queryFn: () => attendanceService.shifts({ page: 1 }),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setEmployee("");
      setWorkDate("");
      setShift("");
      setStatus("present");
      setClockIn("");
      setClockOut("");
      setBreakMinutes("0");
      setNotes("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!workDate) return setError("Select the work date.");
    if (canManage && !employee) return setError("Select an employee.");

    setSaving(true);
    try {
      await attendanceService.createRecord({
        employee: canManage ? employee : undefined,
        work_date: workDate,
        shift: shift || undefined,
        status,
        clock_in: clockIn || undefined,
        clock_out: clockOut || undefined,
        break_minutes: Number(breakMinutes) || 0,
        notes: notes || undefined,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to record the entry."));
    } finally {
      setSaving(false);
    }
  }

  const employeeOptions = (employeesQuery.data?.results ?? []).map((e) => ({
    value: e.id,
    label: `${e.full_name} (${e.employee_number})`,
  }));
  const shiftOptions = [
    { value: "", label: "No shift" },
    ...(shiftsQuery.data?.results ?? []).map((s) => ({
      value: s.id,
      label: s.name,
    })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record attendance"
      description="Log a working day manually. Manual entries need approval unless you are an attendance manager."
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Save entry
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {canManage && (
          <Select
            label="Employee"
            placeholder="Select an employee…"
            options={employeeOptions}
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Work date"
            type="date"
            value={workDate}
            onChange={(e) => setWorkDate(e.target.value)}
          />
          <Select
            label="Status"
            options={ATTENDANCE_STATUS_OPTIONS}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />
        </div>
        <Select
          label="Shift"
          options={shiftOptions}
          value={shift}
          onChange={(e) => setShift(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Clock in"
            type="datetime-local"
            value={clockIn}
            onChange={(e) => setClockIn(e.target.value)}
          />
          <Input
            label="Clock out"
            type="datetime-local"
            value={clockOut}
            onChange={(e) => setClockOut(e.target.value)}
          />
        </div>
        <Input
          label="Break (minutes)"
          type="number"
          min={0}
          value={breakMinutes}
          onChange={(e) => setBreakMinutes(e.target.value)}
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
