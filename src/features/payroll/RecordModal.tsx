import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { payrollService } from "@/services/payroll";
import { getErrorMessage } from "@/services/apiClient";
import type { PayComponent } from "@/types";
import { COMPONENT_TYPE_OPTIONS, fmtMoney } from "./labels";

interface Props {
  recordId: string | null;
  canManage: boolean;
  components: PayComponent[];
  onClose: () => void;
  /** Called after a line or recalculation changes the record. */
  onChanged: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

/** View a payroll record's breakdown and edit its allowance / deduction lines. */
export function RecordModal({
  recordId,
  canManage,
  components,
  onClose,
  onChanged,
}: Props) {
  const queryClient = useQueryClient();
  const [component, setComponent] = useState("");
  const [lineType, setLineType] = useState("allowance");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: record, isLoading } = useQuery({
    queryKey: ["payroll", "record", recordId],
    queryFn: () => payrollService.record(recordId as string),
    enabled: recordId !== null,
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["payroll", "record", recordId] });
    onChanged();
  }

  async function addLine() {
    if (!record) return;
    setError(null);
    if (!amount) return setError("Enter an amount.");
    setBusy(true);
    try {
      await payrollService.createLine({
        record: record.id,
        component: component || null,
        line_type: lineType,
        description,
        amount,
      });
      setComponent("");
      setDescription("");
      setAmount("");
      refresh();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to add the line."));
    } finally {
      setBusy(false);
    }
  }

  async function act(task: Promise<unknown>, fail: string) {
    setError(null);
    setBusy(true);
    try {
      await task;
      refresh();
    } catch (err) {
      setError(getErrorMessage(err, fail));
    } finally {
      setBusy(false);
    }
  }

  const cur = record?.currency ?? "";
  const componentOptions = components.map((c) => ({
    value: c.id,
    label: `${c.name} (${c.component_type_display})`,
  }));

  return (
    <Modal
      open={recordId !== null}
      onClose={onClose}
      title={record ? `Payroll record — ${record.employee_name}` : "Payroll record"}
      footer={
        <>
          {record && canManage && (
            <Button
              variant="outline"
              type="button"
              loading={busy}
              onClick={() =>
                act(
                  payrollService.recalculateRecord(record.id),
                  "Unable to recalculate.",
                )
              }
            >
              Recalculate
            </Button>
          )}
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      {isLoading || !record ? (
        <div className="flex justify-center py-8">
          <Spinner className="h-6 w-6" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{record.status_display}</Badge>
            <span className="text-xs text-muted-foreground">{record.period_name}</span>
          </div>

          <div className="space-y-1.5 rounded-lg border border-border p-3">
            <Row label="Basic salary" value={fmtMoney(record.basic_salary, cur)} />
            <Row label="Allowances" value={fmtMoney(record.total_allowances, cur)} />
            <Row label="Overtime" value={fmtMoney(record.overtime_amount, cur)} />
            <Row label="Deductions" value={fmtMoney(record.total_deductions, cur)} />
            <Row
              label={`Leave without pay (${record.leave_without_pay_days} days)`}
              value={fmtMoney(record.leave_without_pay_amount, cur)}
            />
            <div className="border-t border-border pt-1.5">
              <Row label="Gross pay" value={fmtMoney(record.gross_pay, cur)} />
              <Row label="Net pay" value={fmtMoney(record.net_pay, cur)} />
            </div>
          </div>

          {/* Lines */}
          <div>
            <p className="mb-2 text-sm font-medium">Lines</p>
            {record.lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No allowance / deduction lines.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {record.lines.map((line) => (
                  <li
                    key={line.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-1.5 text-sm"
                  >
                    <span className="min-w-0">
                      <Badge
                        tone={line.line_type === "deduction" ? "danger" : "success"}
                      >
                        {line.line_type}
                      </Badge>
                      <span className="ml-2">{line.description || "—"}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{fmtMoney(line.amount, cur)}</span>
                      {canManage && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          aria-label="Remove line"
                          onClick={() =>
                            act(
                              payrollService.removeLine(line.id),
                              "Unable to remove the line.",
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Add line */}
          {canManage && (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm font-medium">Add a line</p>
              <Select
                label="Component (optional)"
                placeholder="— Manual line —"
                options={componentOptions}
                value={component}
                onChange={(e) => setComponent(e.target.value)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Type"
                  options={COMPONENT_TYPE_OPTIONS}
                  value={lineType}
                  onChange={(e) => setLineType(e.target.value)}
                />
                <Input
                  label="Amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <Input
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <Button loading={busy} onClick={addLine}>
                Add line
              </Button>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
