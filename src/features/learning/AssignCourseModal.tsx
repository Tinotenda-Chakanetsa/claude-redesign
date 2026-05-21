import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { learningService } from "@/services/learning";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Assign a training course to one or more employees. */
export function AssignCourseModal({ open, onClose, onSuccess }: Props) {
  const [course, setCourse] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const coursesQuery = useQuery({
    queryKey: ["learning", "course-options"],
    queryFn: () => learningService.courseOptions(),
    enabled: open,
  });
  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setCourse("");
      setDueDate("");
      setSelected(new Set());
      setFilter("");
      setError(null);
    }
  }, [open]);

  const employees = useMemo(() => {
    const all = employeesQuery.data?.results ?? [];
    const q = filter.trim().toLowerCase();
    return q
      ? all.filter(
          (e) =>
            e.full_name.toLowerCase().includes(q) ||
            e.employee_number.toLowerCase().includes(q),
        )
      : all;
  }, [employeesQuery.data, filter]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit() {
    setError(null);
    if (!course) return setError("Select a course.");
    if (selected.size === 0) return setError("Select at least one employee.");

    setSaving(true);
    try {
      await learningService.assign(
        course,
        [...selected],
        dueDate || undefined,
      );
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to assign the course."));
    } finally {
      setSaving(false);
    }
  }

  const courseOptions = (coursesQuery.data ?? []).map((c) => ({
    value: c.id,
    label: `${c.name} (${c.code})`,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assign course"
      description="Create a training record for each selected employee."
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Assign ({selected.size})
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="Course"
          placeholder="Select a course…"
          options={courseOptions}
          value={course}
          onChange={(e) => setCourse(e.target.value)}
        />
        <Input
          label="Due date (optional)"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <div className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">Employees</span>
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter employees…"
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="max-h-60 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
            {employees.length === 0 ? (
              <p className="px-1 py-2 text-sm text-muted-foreground">
                No employees match.
              </p>
            ) : (
              employees.map((e) => (
                <label
                  key={e.id}
                  className="flex items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(e.id)}
                    onChange={() => toggle(e.id)}
                    className="h-4 w-4 rounded border-input"
                  />
                  {e.full_name}
                  <span className="text-xs text-muted-foreground">
                    {e.employee_number}
                  </span>
                </label>
              ))
            )}
          </div>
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
