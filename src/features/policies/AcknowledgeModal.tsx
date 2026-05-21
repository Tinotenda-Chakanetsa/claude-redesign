import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Textarea";
import { policiesService } from "@/services/policies";
import { getErrorMessage } from "@/services/apiClient";
import type { PolicyAssignment } from "@/types";
import { fmtDate } from "./labels";

interface Props {
  assignment: PolicyAssignment | null;
  onClose: () => void;
  onSuccess: () => void;
}

/** Display the policy + ask the employee to acknowledge it. */
export function AcknowledgeModal({ assignment, onClose, onSuccess }: Props) {
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setComment("");
    setError(null);
  }, [assignment?.id]);

  if (!assignment) return null;
  const acknowledged = assignment.is_acknowledged;

  async function submit() {
    if (!assignment) return;
    setError(null);
    setBusy(true);
    try {
      await policiesService.acknowledge(assignment.id, comment);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not record acknowledgement."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={Boolean(assignment)}
      onClose={onClose}
      title={assignment.policy_title}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Close
          </Button>
          {!acknowledged && (
            <Button onClick={submit} loading={busy}>
              I have read and understood
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={acknowledged ? "success" : "warning"}>
            {acknowledged ? "Acknowledged" : "Pending"}
          </Badge>
          <span className="text-muted-foreground">
            {assignment.policy_code} · v{assignment.current_version || "—"}
          </span>
          {assignment.due_date && (
            <span className="text-muted-foreground">
              Due {fmtDate(assignment.due_date)}
            </span>
          )}
        </div>
        {acknowledged ? (
          <p className="text-sm text-muted-foreground">
            You acknowledged this policy on {fmtDate(assignment.acknowledged_at)}
            .
          </p>
        ) : (
          <>
            <p>
              Please review the policy document carefully before
              acknowledging. You only need to acknowledge once per published
              version — when a new version is published, you'll be asked to
              re-acknowledge.
            </p>
            <Textarea
              label="Comment (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </>
        )}
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </Modal>
  );
}
