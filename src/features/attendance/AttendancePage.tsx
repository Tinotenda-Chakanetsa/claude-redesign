import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { CalendarClock, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { attendanceService } from "@/services/attendance";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { AttendanceRecord, Shift, Timesheet } from "@/types";
import { ClockWidget } from "./ClockWidget";
import { ManualEntryModal } from "./ManualEntryModal";
import { ShiftFormModal } from "./ShiftFormModal";
import { TimesheetFormModal } from "./TimesheetFormModal";
import { TimesheetModal } from "./TimesheetModal";
import {
  ATTENDANCE_STATUS_FILTER,
  TIMESHEET_STATUS_FILTER,
  approvalStatusTone,
  attendanceStatusTone,
  fmtDate,
  fmtMinutes,
  fmtTime,
  timesheetStatusTone,
} from "./labels";

type Tab = "mine" | "timesheets" | "exceptions" | "shifts";

/** Short summary of why a record is an exception. */
function exceptionReason(r: AttendanceRecord): string {
  const reasons: string[] = [];
  if (r.is_late) reasons.push(`Late ${r.late_minutes}m`);
  if (r.is_early_departure) reasons.push(`Early ${r.early_departure_minutes}m`);
  if (r.status === "absent") reasons.push("Absent");
  if (r.approval_status === "pending") reasons.push("Needs approval");
  return reasons.join(" · ") || "—";
}

export default function AttendancePage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission("attendance.manage");
  const canReview = canManage || hasPermission("employees.view_team");

  const tabs: [Tab, string][] = [
    ["mine", "My attendance"],
    ["timesheets", "Timesheets"],
    ["exceptions", "Exceptions"],
    ...(canManage ? ([["shifts", "Shifts"]] as [Tab, string][]) : []),
  ];

  const [tab, setTab] = useState<Tab>("mine");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<"entry" | "timesheet" | "shift" | null>(null);
  const [editShift, setEditShift] = useState<Shift | null>(null);
  const [openTimesheet, setOpenTimesheet] = useState<Timesheet | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
    setStatus("");
  }, [tab]);
  useEffect(() => setPage(1), [status]);

  const myRecordsQuery = useQuery({
    queryKey: ["attendance", "my-records", { status, page }],
    queryFn: () =>
      attendanceService.myRecords({ status: status || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "mine",
  });
  const timesheetsQuery = useQuery({
    queryKey: ["attendance", "timesheets", { status, page }],
    queryFn: () =>
      attendanceService.timesheets({ status: status || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "timesheets",
  });
  const exceptionsQuery = useQuery({
    queryKey: ["attendance", "exceptions", { page }],
    queryFn: () => attendanceService.exceptions({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "exceptions",
  });
  const shiftsQuery = useQuery({
    queryKey: ["attendance", "shifts", { page }],
    queryFn: () => attendanceService.shifts({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "shifts",
  });

  async function decideRecord(r: AttendanceRecord, approved: boolean) {
    setActionError(null);
    setRowBusy(r.id);
    try {
      if (approved) await attendanceService.approveRecord(r.id);
      else await attendanceService.rejectRecord(r.id);
      exceptionsQuery.refetch();
    } catch (err) {
      setActionError(getErrorMessage(err, "Unable to review the record."));
    } finally {
      setRowBusy(null);
    }
  }

  const myColumns: Column<AttendanceRecord>[] = [
    { key: "date", header: "Date", render: (r) => fmtDate(r.work_date) },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={attendanceStatusTone(r.status)}>{r.status_display}</Badge>
      ),
    },
    { key: "in", header: "Clock in", render: (r) => fmtTime(r.clock_in) },
    { key: "out", header: "Clock out", render: (r) => fmtTime(r.clock_out) },
    { key: "worked", header: "Worked", render: (r) => fmtMinutes(r.worked_minutes) },
    {
      key: "overtime",
      header: "Overtime",
      render: (r) => fmtMinutes(r.overtime_minutes),
    },
    {
      key: "approval",
      header: "Approval",
      render: (r) => (
        <Badge tone={approvalStatusTone(r.approval_status)}>
          {r.approval_status_display}
        </Badge>
      ),
    },
  ];

  const timesheetColumns: Column<Timesheet>[] = [
    { key: "employee", header: "Employee", render: (t) => t.employee_name },
    {
      key: "period",
      header: "Period",
      render: (t) => `${fmtDate(t.period_start)} → ${fmtDate(t.period_end)}`,
    },
    { key: "days", header: "Days", render: (t) => t.totals.days },
    {
      key: "worked",
      header: "Worked",
      render: (t) => fmtMinutes(t.totals.worked_minutes),
    },
    {
      key: "status",
      header: "Status",
      render: (t) => (
        <Badge tone={timesheetStatusTone(t.status)}>{t.status_display}</Badge>
      ),
    },
  ];

  const exceptionColumns: Column<AttendanceRecord>[] = [
    { key: "date", header: "Date", render: (r) => fmtDate(r.work_date) },
    { key: "employee", header: "Employee", render: (r) => r.employee_name },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={attendanceStatusTone(r.status)}>{r.status_display}</Badge>
      ),
    },
    { key: "reason", header: "Issue", render: (r) => exceptionReason(r) },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (r) =>
        canReview && r.approval_status === "pending" ? (
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              loading={rowBusy === r.id}
              onClick={() => decideRecord(r, false)}
            >
              Reject
            </Button>
            <Button
              size="sm"
              loading={rowBusy === r.id}
              onClick={() => decideRecord(r, true)}
            >
              Approve
            </Button>
          </div>
        ) : null,
    },
  ];

  const shiftColumns: Column<Shift>[] = [
    { key: "name", header: "Shift", render: (s) => s.name },
    { key: "code", header: "Code", render: (s) => s.code },
    {
      key: "time",
      header: "Hours",
      render: (s) => `${s.start_time.slice(0, 5)} – ${s.end_time.slice(0, 5)}`,
    },
    { key: "break", header: "Break", render: (s) => `${s.break_minutes}m` },
    {
      key: "active",
      header: "Status",
      render: (s) => (
        <Badge tone={s.is_active ? "success" : "neutral"}>
          {s.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const pageData =
    tab === "mine"
      ? myRecordsQuery.data
      : tab === "timesheets"
        ? timesheetsQuery.data
        : tab === "exceptions"
          ? exceptionsQuery.data
          : shiftsQuery.data;
  const totalPages = pageData?.total_pages ?? 1;

  const headerAction =
    tab === "mine" ? (
      <Button onClick={() => setModal("entry")}>
        <Plus className="h-4 w-4" />
        Record entry
      </Button>
    ) : tab === "timesheets" ? (
      <Button onClick={() => setModal("timesheet")}>
        <Plus className="h-4 w-4" />
        Open timesheet
      </Button>
    ) : tab === "shifts" ? (
      <Button
        onClick={() => {
          setEditShift(null);
          setModal("shift");
        }}
      >
        <Plus className="h-4 w-4" />
        New shift
      </Button>
    ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Time & Attendance"
        description="Clock in and out, manage timesheets and review attendance exceptions."
        action={headerAction}
      />

      {tab === "mine" && (
        <ClockWidget onChanged={() => myRecordsQuery.refetch()} />
      )}

      <Card>
        <CardBody className="space-y-4 pt-5">
          <div className="flex gap-1 border-b border-border">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={
                  "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors " +
                  (tab === key
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground")
                }
              >
                {label}
              </button>
            ))}
          </div>

          {(tab === "mine" || tab === "timesheets") && (
            <div className="w-52">
              <Select
                options={
                  tab === "mine"
                    ? ATTENDANCE_STATUS_FILTER
                    : TIMESHEET_STATUS_FILTER
                }
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
          )}

          {actionError && (
            <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {actionError}
            </p>
          )}

          {tab === "mine" &&
            (myRecordsQuery.isError ? (
              <EmptyState
                icon={CalendarClock}
                title="Could not load attendance"
                description={getErrorMessage(myRecordsQuery.error)}
              />
            ) : (
              <DataTable
                columns={myColumns}
                rows={myRecordsQuery.data?.results ?? []}
                rowKey={(r) => r.id}
                loading={myRecordsQuery.isLoading}
                empty={
                  <EmptyState
                    icon={CalendarClock}
                    title="No attendance yet"
                    description="Clock in above or record an entry to get started."
                  />
                }
              />
            ))}

          {tab === "timesheets" &&
            (timesheetsQuery.isError ? (
              <EmptyState
                icon={CalendarClock}
                title="Could not load timesheets"
                description={getErrorMessage(timesheetsQuery.error)}
              />
            ) : (
              <DataTable
                columns={timesheetColumns}
                rows={timesheetsQuery.data?.results ?? []}
                rowKey={(t) => t.id}
                loading={timesheetsQuery.isLoading}
                onRowClick={(t) => setOpenTimesheet(t)}
                empty={
                  <EmptyState
                    icon={CalendarClock}
                    title="No timesheets"
                    description="Open a timesheet to group a period for approval."
                  />
                }
              />
            ))}

          {tab === "exceptions" &&
            (exceptionsQuery.isError ? (
              <EmptyState
                icon={CalendarClock}
                title="Could not load exceptions"
                description={getErrorMessage(exceptionsQuery.error)}
              />
            ) : (
              <DataTable
                columns={exceptionColumns}
                rows={exceptionsQuery.data?.results ?? []}
                rowKey={(r) => r.id}
                loading={exceptionsQuery.isLoading}
                empty={
                  <EmptyState
                    icon={CalendarClock}
                    title="No exceptions"
                    description="Late arrivals, absences and unapproved entries appear here."
                  />
                }
              />
            ))}

          {tab === "shifts" &&
            (shiftsQuery.isError ? (
              <EmptyState
                icon={CalendarClock}
                title="Could not load shifts"
                description={getErrorMessage(shiftsQuery.error)}
              />
            ) : (
              <DataTable
                columns={shiftColumns}
                rows={shiftsQuery.data?.results ?? []}
                rowKey={(s) => s.id}
                loading={shiftsQuery.isLoading}
                onRowClick={(s) => {
                  setEditShift(s);
                  setModal("shift");
                }}
                empty={
                  <EmptyState
                    icon={CalendarClock}
                    title="No shifts"
                    description="Define a work shift to track lateness and overtime."
                  />
                }
              />
            ))}

          {pageData && pageData.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {pageData.count} record{pageData.count === 1 ? "" : "s"} · page{" "}
                {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      <ManualEntryModal
        open={modal === "entry"}
        canManage={canManage}
        onClose={() => setModal(null)}
        onSuccess={() => myRecordsQuery.refetch()}
      />
      <TimesheetFormModal
        open={modal === "timesheet"}
        canManage={canManage}
        onClose={() => setModal(null)}
        onSuccess={() => timesheetsQuery.refetch()}
      />
      <ShiftFormModal
        open={modal === "shift"}
        shift={editShift}
        onClose={() => {
          setModal(null);
          setEditShift(null);
        }}
        onSuccess={() => shiftsQuery.refetch()}
      />
      <TimesheetModal
        timesheet={openTimesheet}
        canManage={canManage}
        onClose={() => setOpenTimesheet(null)}
        onChanged={() => timesheetsQuery.refetch()}
      />
    </div>
  );
}
