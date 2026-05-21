import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Textarea";
import { attendanceService } from "@/services/attendance";
import { getErrorMessage } from "@/services/apiClient";
import type { Timesheet } from "@/types";
import {
  approvalStatusTone,
  attendanceStatusTone,
  fmtDate,
  fmtMinutes,
  timesheetStatusTone,
} from "./labels";

interface Props {
  timesheet: Timesheet | null;
  /** True when the caller may approve/reject and export to payroll. */
  canManage: boolean;
  onClose: () => void;
  onChanged: () => void;
}

/** Timesheet detail — totals, linked records and the approval lifecycle. */
export function TimesheetModal({ timesheet, canManage, onClose, onChanged }: Props) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const recordsQuery = useQuery({
    queryKey: ["attendance", "timesheet-records", timesheet?.id],
    queryFn: () => attendanceService.timesheetRecords(timesheet!.id),
    enabled: timesheet !== null,
  });

  async function run(action: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await action();
      onChanged();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to update the timesheet."));
    } finally {
      setBusy(false);
    }
  }

  async function download(format: "csv" | "xlsx") {
    if (!timesheet) return;
    setError(null);
    setBusy(true);
    try {
      const blob = await attendanceService.exportTimesheet(timesheet.id, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `timesheet_${timesheet.period_start}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to export the timesheet."));
    } finally {
      setBusy(false);
    }
  }

  if (!timesheet) return null;

  const status = timesheet.status;
  const totals = timesheet.totals;
  const canSubmit = status === "draft" || status === "rejected";
  const canReview = status === "submitted";
  const canExport = canManage && status === "approved";

  return (
    <Modal
      open={timesheet !== null}
      onClose={onClose}
      className="max-w-2xl"
      title={`Timesheet — ${timesheet.employee_name}`}
      description={`${fmtDate(timesheet.period_start)} → ${fmtDate(timesheet.period_end)}`}
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="outline"
            onClick={() => download("csv")}
            disabled={busy}
          >
            Export CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => download("xlsx")}
            disabled={busy}
          >
            Export XLSX
          </Button>
          {canSubmit && (
            <Button
              loading={busy}
              onClick={() => run(() => attendanceService.submitTimesheet(timesheet.id))}
            >
              Submit
            </Button>
          )}
          {canReview && (
            <>
              <Button
                variant="danger"
                loading={busy}
                onClick={() =>
                  run(() => attendanceService.rejectTimesheet(timesheet.id, note))
                }
              >
                Reject
              </Button>
              <Button
                loading={busy}
                onClick={() =>
                  run(() => attendanceService.approveTimesheet(timesheet.id, note))
                }
              >
                Approve
              </Button>
            </>
          )}
          {canExport && (
            <Button
              loading={busy}
              onClick={() => run(() => attendanceService.markExported(timesheet.id))}
            >
              Mark exported
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge tone={timesheetStatusTone(status)}>
            {timesheet.status_display}
          </Badge>
          {timesheet.exported_at && (
            <span className="text-xs text-muted-foreground">
              Exported {fmtDate(timesheet.exported_at)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ["Days", String(totals.days)],
            ["Worked", fmtMinutes(totals.worked_minutes)],
            ["Overtime", fmtMinutes(totals.overtime_minutes)],
            ["Late days", String(totals.late_days)],
            ["Absent days", String(totals.absent_days)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border border-border bg-muted/30 px-3 py-2"
            >
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-sm font-semibold text-foreground">{value}</p>
            </div>
          ))}
        </div>

        {timesheet.decision_note && (
          <p className="rounded-lg bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            Reviewer note: {timesheet.decision_note}
          </p>
        )}

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Records
          </p>
          {recordsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading records…</p>
          ) : (recordsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No records linked yet — records in the period are attached when
              the timesheet is submitted.
            </p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Worked</th>
                    <th className="px-3 py-2">Overtime</th>
                    <th className="px-3 py-2">Approval</th>
                  </tr>
                </thead>
                <tbody>
                  {(recordsQuery.data ?? []).map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-3 py-2">{fmtDate(r.work_date)}</td>
                      <td className="px-3 py-2">
                        <Badge tone={attendanceStatusTone(r.status)}>
                          {r.status_display}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">{fmtMinutes(r.worked_minutes)}</td>
                      <td className="px-3 py-2">
                        {fmtMinutes(r.overtime_minutes)}
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={approvalStatusTone(r.approval_status)}>
                          {r.approval_status_display}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {canReview && (
          <Textarea
            label="Reviewer note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
