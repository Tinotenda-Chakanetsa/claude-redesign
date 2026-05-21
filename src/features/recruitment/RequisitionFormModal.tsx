import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { recruitmentService } from "@/services/recruitment";
import { getErrorMessage } from "@/services/apiClient";
import { useRecruitmentRefs } from "./useRefs";
import { EMPLOYMENT_TYPE_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a job requisition (a request to hire). */
export function RequisitionFormModal({ open, onClose, onSuccess }: Props) {
  const refs = useRecruitmentRefs(open);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [grade, setGrade] = useState("");
  const [headcount, setHeadcount] = useState("1");
  const [employmentType, setEmploymentType] = useState("full_time");
  const [hiringManager, setHiringManager] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle("");
      setDepartment("");
      setJobTitle("");
      setGrade("");
      setHeadcount("1");
      setEmploymentType("full_time");
      setHiringManager("");
      setReason("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!title.trim()) return setError("A title is required.");

    setSaving(true);
    try {
      await recruitmentService.createRequisition({
        title: title.trim(),
        department: department || null,
        job_title: jobTitle || null,
        grade: grade || null,
        headcount: headcount ? Number(headcount) : 1,
        employment_type: employmentType,
        hiring_manager: hiringManager || null,
        reason,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the requisition."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New job requisition"
      description="A reference is assigned automatically on creation."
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
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Department (optional)"
            placeholder="— None —"
            options={refs.departments}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
          <Select
            label="Job title (optional)"
            placeholder="— None —"
            options={refs.jobTitles}
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
          <Select
            label="Grade (optional)"
            placeholder="— None —"
            options={refs.grades}
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
          />
          <Input
            label="Headcount"
            type="number"
            value={headcount}
            onChange={(e) => setHeadcount(e.target.value)}
          />
          <Select
            label="Employment type"
            options={EMPLOYMENT_TYPE_OPTIONS}
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
          />
          <Select
            label="Hiring manager (optional)"
            placeholder="— None —"
            options={refs.employees}
            value={hiringManager}
            onChange={(e) => setHiringManager(e.target.value)}
          />
        </div>
        <Textarea
          label="Reason"
          placeholder="Why is this role needed?"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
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
