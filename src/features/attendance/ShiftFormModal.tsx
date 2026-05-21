import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { attendanceService } from "@/services/attendance";
import { getErrorMessage } from "@/services/apiClient";
import type { Shift } from "@/types";

interface Props {
  open: boolean;
  /** The shift being edited, or null to create a new one. */
  shift: Shift | null;
  onClose: () => void;
  onSuccess: () => void;
}

const ACTIVE_OPTIONS = [
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

/** Create or edit a configurable work shift. */
export function ShiftFormModal({ open, shift, onClose, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:30");
  const [breakMinutes, setBreakMinutes] = useState("60");
  const [graceIn, setGraceIn] = useState("10");
  const [graceOut, setGraceOut] = useState("10");
  const [isActive, setIsActive] = useState("true");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(shift?.name ?? "");
    setCode(shift?.code ?? "");
    setDescription(shift?.description ?? "");
    setStartTime(shift?.start_time?.slice(0, 5) ?? "09:00");
    setEndTime(shift?.end_time?.slice(0, 5) ?? "17:30");
    setBreakMinutes(String(shift?.break_minutes ?? 60));
    setGraceIn(String(shift?.grace_in_minutes ?? 10));
    setGraceOut(String(shift?.grace_out_minutes ?? 10));
    setIsActive(shift ? String(shift.is_active) : "true");
    setError(null);
  }, [open, shift]);

  async function submit() {
    setError(null);
    if (!name.trim()) return setError("Enter a shift name.");
    if (!code.trim()) return setError("Enter a shift code.");

    const payload = {
      name: name.trim(),
      code: code.trim(),
      description: description.trim(),
      start_time: startTime,
      end_time: endTime,
      break_minutes: Number(breakMinutes) || 0,
      grace_in_minutes: Number(graceIn) || 0,
      grace_out_minutes: Number(graceOut) || 0,
      is_active: isActive === "true",
    };
    setSaving(true);
    try {
      if (shift) {
        await attendanceService.updateShift(shift.id, payload);
      } else {
        await attendanceService.createShift(payload);
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save the shift."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={shift ? "Edit shift" : "New shift"}
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            {shift ? "Save changes" : "Create shift"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start time"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <Input
            label="End time"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Break (min)"
            type="number"
            min={0}
            value={breakMinutes}
            onChange={(e) => setBreakMinutes(e.target.value)}
          />
          <Input
            label="Grace in (min)"
            type="number"
            min={0}
            value={graceIn}
            onChange={(e) => setGraceIn(e.target.value)}
          />
          <Input
            label="Grace out (min)"
            type="number"
            min={0}
            value={graceOut}
            onChange={(e) => setGraceOut(e.target.value)}
          />
        </div>
        <Select
          label="Status"
          options={ACTIVE_OPTIONS}
          value={isActive}
          onChange={(e) => setIsActive(e.target.value)}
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
