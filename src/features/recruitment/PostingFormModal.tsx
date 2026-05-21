import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { recruitmentService } from "@/services/recruitment";
import { getErrorMessage } from "@/services/apiClient";
import { useRecruitmentRefs } from "./useRefs";
import { EMPLOYMENT_TYPE_OPTIONS, POSTING_STATUS_OPTIONS } from "./labels";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Create a job posting (a published advert). */
export function PostingFormModal({ open, onClose, onSuccess }: Props) {
  const refs = useRecruitmentRefs(open);
  const [requisition, setRequisition] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState("full_time");
  const [status, setStatus] = useState("draft");
  const [isInternal, setIsInternal] = useState(false);
  const [postedDate, setPostedDate] = useState("");
  const [closingDate, setClosingDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setRequisition("");
      setTitle("");
      setDescription("");
      setLocation("");
      setEmploymentType("full_time");
      setStatus("draft");
      setIsInternal(false);
      setPostedDate("");
      setClosingDate("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!title.trim()) return setError("A title is required.");

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        requisition: requisition || null,
        title: title.trim(),
        description,
        location: location || null,
        employment_type: employmentType,
        status,
        is_internal: isInternal,
      };
      if (postedDate) payload.posted_date = postedDate;
      if (closingDate) payload.closing_date = closingDate;
      await recruitmentService.createPosting(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the posting."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New job posting"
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
        <Select
          label="Requisition (optional)"
          placeholder="— None —"
          options={refs.requisitions}
          value={requisition}
          onChange={(e) => setRequisition(e.target.value)}
        />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Location (optional)"
            placeholder="— None —"
            options={refs.locations}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <Select
            label="Employment type"
            options={EMPLOYMENT_TYPE_OPTIONS}
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
          />
          <Select
            label="Status"
            options={POSTING_STATUS_OPTIONS}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />
          <Input
            label="Posted date"
            type="date"
            value={postedDate}
            onChange={(e) => setPostedDate(e.target.value)}
          />
          <Input
            label="Closing date"
            type="date"
            value={closingDate}
            onChange={(e) => setClosingDate(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isInternal}
            onChange={(e) => setIsInternal(e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          Internal vacancy (announced to all employees)
        </label>
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
