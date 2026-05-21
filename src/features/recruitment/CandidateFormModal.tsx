import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { recruitmentService } from "@/services/recruitment";
import { getErrorMessage } from "@/services/apiClient";
import { useRecruitmentRefs } from "./useRefs";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Register a candidate against a job posting. */
export function CandidateFormModal({ open, onClose, onSuccess }: Props) {
  const refs = useRecruitmentRefs(open);
  const [posting, setPosting] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState("");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setPosting("");
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setSource("");
      setSummary("");
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      return setError("First and last name are required.");
    }
    if (!email.trim()) return setError("An email address is required.");

    setSaving(true);
    try {
      await recruitmentService.createCandidate({
        posting: posting || null,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        phone,
        source,
        summary,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to register the candidate."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New candidate"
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
        <Select
          label="Job posting (optional)"
          placeholder="— None —"
          options={refs.postings}
          value={posting}
          onChange={(e) => setPosting(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="First name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <Input
            label="Last name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <Input
          label="Source"
          placeholder="e.g. LinkedIn, referral, careers page"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />
        <Textarea
          label="Summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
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
