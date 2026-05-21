import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { hrCasesService } from "@/services/hrCases";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import { PRIORITY_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  /** When true, HR may raise the case on behalf of another employee. */
  canManage: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Raise an HR case. */
export function RaiseCaseModal({ open, canManage, onClose, onSuccess }: Props) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("medium");
  const [employee, setEmployee] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ["hr-cases", "category-options"],
    queryFn: () => hrCasesService.categoryOptions(),
    enabled: open,
  });
  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open && canManage,
  });

  useEffect(() => {
    if (open) {
      setSubject("");
      setDescription("");
      setCategory("");
      setPriority("medium");
      setEmployee("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!subject.trim()) return setError("A subject is required.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        subject: subject.trim(),
        description,
        priority,
      };
      if (category) payload.category = category;
      if (canManage && employee) payload.employee = employee;
      await hrCasesService.createCase(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to raise the case."));
    } finally {
      setSaving(false);
    }
  }

  const categoryOptions = (categoriesQuery.data ?? []).map((c) => ({
    value: c.id,
    label: c.name,
  }));
  const employeeOptions = (employeesQuery.data?.results ?? []).map((e) => ({
    value: e.id,
    label: `${e.full_name} (${e.employee_number})`,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Raise an HR case"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Raise case
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {canManage && (
          <Select
            label="Raise for (optional)"
            placeholder="— Myself —"
            options={employeeOptions}
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          />
        )}
        <Input
          label="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Category (optional)"
            placeholder="— None —"
            options={categoryOptions}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <Select
            label="Priority"
            options={PRIORITY_OPTIONS}
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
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
