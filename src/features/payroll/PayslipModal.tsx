import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { Payslip } from "@/types";
import { fmtDate } from "./labels";

/** Turn a snapshot key into a readable label ("net_pay" -> "Net pay"). */
function humanise(key: string): string {
  const text = key.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Recursively render a payslip snapshot value. */
function SnapshotValue({ value }: { value: unknown }) {
  if (value == null || value === "") return <span>—</span>;
  if (Array.isArray(value)) {
    if (value.length === 0) return <span>—</span>;
    return (
      <ul className="space-y-1">
        {value.map((item, i) => (
          <li key={i} className="rounded-md border border-border px-2 py-1">
            <SnapshotValue value={item} />
          </li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") {
    return (
      <dl className="space-y-1">
        {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-xs text-muted-foreground">{humanise(k)}</dt>
            <dd className="text-right text-sm">
              <SnapshotValue value={v} />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return <span>{String(value)}</span>;
}

interface Props {
  payslip: Payslip | null;
  onClose: () => void;
}

/** Read-only payslip detail showing the frozen snapshot. */
export function PayslipModal({ payslip, onClose }: Props) {
  return (
    <Modal
      open={payslip !== null}
      onClose={onClose}
      title={payslip ? `Payslip ${payslip.reference}` : "Payslip"}
      description={payslip?.period_name}
      footer={
        <Button type="button" onClick={onClose}>
          Close
        </Button>
      }
    >
      {payslip && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge tone={payslip.is_published ? "success" : "neutral"}>
              {payslip.is_published ? "Published" : "Draft"}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {payslip.is_published
                ? `Published ${fmtDate(payslip.published_at)}`
                : "Not yet published"}
            </span>
          </div>
          <div className="rounded-lg border border-border p-3">
            <SnapshotValue value={payslip.snapshot} />
          </div>
        </div>
      )}
    </Modal>
  );
}
