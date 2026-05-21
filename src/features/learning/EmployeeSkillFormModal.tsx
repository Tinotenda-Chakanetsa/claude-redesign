import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { learningService } from "@/services/learning";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import { PROFICIENCY_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Record a skill held by an employee. */
export function EmployeeSkillFormModal({ open, onClose, onSuccess }: Props) {
  const [employee, setEmployee] = useState("");
  const [skill, setSkill] = useState("");
  const [proficiency, setProficiency] = useState("beginner");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open,
  });
  const skillsQuery = useQuery({
    queryKey: ["learning", "skill-options"],
    queryFn: () => learningService.skillOptions(),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setEmployee("");
      setSkill("");
      setProficiency("beginner");
      setNotes("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!employee) return setError("Select an employee.");
    if (!skill) return setError("Select a skill.");

    setSaving(true);
    try {
      await learningService.createEmployeeSkill({
        employee,
        skill,
        proficiency,
        notes,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to record the skill."));
    } finally {
      setSaving(false);
    }
  }

  const employeeOptions = (employeesQuery.data?.results ?? []).map((e) => ({
    value: e.id,
    label: `${e.full_name} (${e.employee_number})`,
  }));
  const skillOptions = (skillsQuery.data ?? []).map((s) => ({
    value: s.id,
    label: s.name,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record employee skill"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Save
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
          label="Skill"
          placeholder="Select a skill…"
          options={skillOptions}
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
        />
        <Select
          label="Proficiency"
          options={PROFICIENCY_OPTIONS}
          value={proficiency}
          onChange={(e) => setProficiency(e.target.value)}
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
