import type { ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { AuditLog } from "@/types";
import { actionTone, fmtDateTime, humanise } from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{value || "—"}</dd>
    </div>
  );
}

interface Props {
  log: AuditLog | null;
  onClose: () => void;
}

/** Read-only detail of a single audit-log entry. */
export function AuditLogDetailModal({ log, onClose }: Props) {
  return (
    <Modal
      open={log !== null}
      onClose={onClose}
      title="Audit entry"
      description={log ? humanise(log.action) : undefined}
      footer={
        <Button type="button" onClick={onClose}>
          Close
        </Button>
      }
    >
      {log && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge tone={actionTone(log.action)}>{humanise(log.action)}</Badge>
            <span className="text-xs text-muted-foreground">
              {fmtDateTime(log.created_at)}
            </span>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Entity type" value={log.entity_type} />
            <Field label="Entity ID" value={log.entity_id} />
            <Field label="Actor" value={log.actor_email} />
            <Field label="IP address" value={log.ip_address} />
            <Field label="Request ID" value={log.request_id} />
            <Field label="Reason" value={log.reason} />
          </dl>

          {log.description && (
            <Field label="Description" value={log.description} />
          )}

          {log.changes && Object.keys(log.changes).length > 0 && (
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Changes</p>
              <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 text-xs">
                {JSON.stringify(log.changes, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
