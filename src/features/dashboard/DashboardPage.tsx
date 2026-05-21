import type { LucideIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  AlertTriangle,
  Bell,
  Cake,
  CalendarClock,
  Clock,
  FileWarning,
  GraduationCap,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageLoader } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuthStore } from "@/store/authStore";
import { reportsService } from "@/services/reports";
import { getErrorMessage } from "@/services/apiClient";

/*
 * Role-based dashboard. HR / reports.view holders see the organisation
 * overview; everyone else sees a self-service summary. Both are served
 * by the live `/reports/dashboard/` endpoint.
 */

interface HrDashboard {
  total_employees: number;
  active_employees: number;
  new_hires_30d: number;
  exits_30d: number;
  contracts_expiring_90d: number;
  nearing_retirement_365d: number;
  probation_ending_30d: number;
  missing_required_documents: number;
  pending_leave_approvals: number;
  pending_timesheet_approvals: number;
  attendance_exceptions_30d: number;
  open_vacancies: number;
  upcoming_birthdays: { name: string; date: string }[];
  department_breakdown: { department: string; count: number }[];
}

interface EmployeeDashboard {
  leave_balances: { leave_type: string; available: number | string }[];
  pending_requests: number;
  missing_documents: number;
  unread_notifications: number;
  worked_hours_this_month: number;
}

interface ManagerDashboard {
  direct_reports: number;
  pending_leave_requests: number;
  team_on_leave_today: number;
  team_probation_ending_30d: number;
  team_contracts_expiring_90d: number;
  team_pending_timesheets: number;
  note?: string;
}

type MetricTone = "primary" | "accent";

interface MetricCardProps {
  label: string;
  value: number | string;
  hint: string;
  icon: LucideIcon;
  /** "accent" tints the icon chip yellow — use for birthdays / new hires. */
  tone?: MetricTone;
}

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: MetricCardProps) {
  const chipClasses =
    tone === "accent"
      ? "bg-accent-soft text-accent-foreground"
      : "bg-primary/10 text-primary";
  return (
    <Card>
      <CardBody className="pt-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </div>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-lg ${chipClasses}`}
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
      </CardBody>
    </Card>
  );
}

function fmtBirthday(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function HrView({ m }: { m: HrDashboard }) {
  const alerts = [
    {
      label: "Contracts expiring soon",
      count: m.contracts_expiring_90d,
      tone: "warning" as const,
      hint: "Within 90 days",
    },
    {
      label: "Probation ending soon",
      count: m.probation_ending_30d,
      tone: "info" as const,
      hint: "Within 30 days",
    },
    {
      label: "Missing required documents",
      count: m.missing_required_documents,
      tone: "danger" as const,
      hint: "Action required",
    },
    {
      label: "Nearing retirement",
      count: m.nearing_retirement_365d,
      tone: "neutral" as const,
      hint: "Within 12 months",
    },
    {
      label: "Attendance exceptions",
      count: m.attendance_exceptions_30d,
      tone: "warning" as const,
      hint: "Last 30 days",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Active employees"
          value={m.active_employees}
          hint={`${m.total_employees} total on record`}
          icon={Users}
        />
        <MetricCard
          label="New hires (30d)"
          value={m.new_hires_30d}
          hint={`${m.exits_30d} exit(s) in the same period`}
          icon={UserPlus}
          tone="accent"
        />
        <MetricCard
          label="Pending leave approvals"
          value={m.pending_leave_approvals}
          hint="Awaiting a decision"
          icon={UserCheck}
        />
        <MetricCard
          label="Open vacancies"
          value={m.open_vacancies}
          hint="Across the organisation"
          icon={TrendingUp}
        />
        <MetricCard
          label="Pending timesheets"
          value={m.pending_timesheet_approvals}
          hint="Awaiting approval"
          icon={Clock}
        />
        <MetricCard
          label="Attendance exceptions"
          value={m.attendance_exceptions_30d}
          hint="Late, absent or unapproved (30d)"
          icon={AlertTriangle}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Headcount by department"
            description="Active employees per department"
          />
          <CardBody>
            {m.department_breakdown.length === 0 ? (
              <EmptyState icon={Users} title="No department data yet" />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart
                  data={m.department_breakdown}
                  margin={{ left: 0, right: 8, top: 8 }}
                >
                  <XAxis
                    dataKey="department"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="HR alerts" description="Items needing attention" />
          <CardBody className="space-y-2.5">
            {alerts.map((a) => (
              <div
                key={a.label}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <FileWarning className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{a.label}</p>
                    <p className="text-[11px] text-muted-foreground">{a.hint}</p>
                  </div>
                </div>
                <Badge tone={a.tone}>{a.count}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Upcoming birthdays"
          action={
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-foreground">
              <Cake className="h-[18px] w-[18px]" />
            </span>
          }
        />
        <CardBody>
          {m.upcoming_birthdays.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No birthdays in the next 7 days.
            </p>
          ) : (
            <div className="space-y-2.5">
              {m.upcoming_birthdays.map((b) => (
                <div
                  key={`${b.name}-${b.date}`}
                  className="flex items-center justify-between"
                >
                  <p className="text-sm font-medium">{b.name}</p>
                  <Badge tone="accent">{fmtBirthday(b.date)}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function EmployeeView({ m }: { m: EmployeeDashboard }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Pending leave requests"
          value={m.pending_requests}
          hint="Awaiting approval"
          icon={CalendarClock}
        />
        <MetricCard
          label="Missing documents"
          value={m.missing_documents}
          hint="Required uploads"
          icon={FileWarning}
        />
        <MetricCard
          label="Unread notifications"
          value={m.unread_notifications}
          hint="In your inbox"
          icon={Bell}
        />
        <MetricCard
          label="Hours this month"
          value={m.worked_hours_this_month}
          hint="From your attendance records"
          icon={Clock}
        />
        <MetricCard
          label="Leave types"
          value={m.leave_balances.length}
          hint="With a balance this year"
          icon={GraduationCap}
        />
      </div>

      <Card>
        <CardHeader
          title="Your leave balances"
          description="Available days for the current year"
        />
        <CardBody>
          {m.leave_balances.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No leave balances have been set up yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {m.leave_balances.map((b) => (
                <div
                  key={b.leave_type}
                  className="rounded-lg border border-border px-3 py-2.5"
                >
                  <p className="text-xs text-muted-foreground">{b.leave_type}</p>
                  <p className="mt-0.5 text-lg font-semibold">{b.available}</p>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function ManagerView({ m }: { m: ManagerDashboard }) {
  if (m.note) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            icon={Users}
            title="No team data"
            description={m.note}
          />
        </CardBody>
      </Card>
    );
  }
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="Direct reports"
          value={m.direct_reports}
          hint="People you manage"
          icon={Users}
        />
        <MetricCard
          label="Pending leave requests"
          value={m.pending_leave_requests}
          hint="Awaiting your decision"
          icon={UserCheck}
        />
        <MetricCard
          label="On leave today"
          value={m.team_on_leave_today}
          hint="Team members away"
          icon={CalendarClock}
        />
        <MetricCard
          label="Pending timesheets"
          value={m.team_pending_timesheets}
          hint="Submitted by your team"
          icon={Clock}
        />
        <MetricCard
          label="Probation ending (30d)"
          value={m.team_probation_ending_30d}
          hint="Confirmation due soon"
          icon={UserPlus}
        />
        <MetricCard
          label="Contracts expiring (90d)"
          value={m.team_contracts_expiring_90d}
          hint="Renewal conversations"
          icon={AlertTriangle}
        />
      </div>
    </div>
  );
}

type Audience = "hr" | "manager" | "employee";

function pickAudience(hasPermission: (code: string) => boolean): Audience {
  if (hasPermission("employees.view_employee")) return "hr";
  if (hasPermission("employees.view_team")) return "manager";
  return "employee";
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const audience = pickAudience(hasPermission);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["dashboard", audience],
    queryFn: () => reportsService.dashboard(audience),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">
          Welcome back, {user?.first_name || "there"} 👋
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Here is what is happening across your organisation today.
        </p>
      </div>

      {isLoading && <PageLoader label="Loading your dashboard…" />}

      {isError && (
        <Card>
          <CardBody>
            <EmptyState
              icon={FileWarning}
              title="Could not load the dashboard"
              description={getErrorMessage(error)}
            />
          </CardBody>
        </Card>
      )}

      {data && audience === "hr" && (
        <HrView m={data.metrics as unknown as HrDashboard} />
      )}
      {data && audience === "manager" && (
        <ManagerView m={data.metrics as unknown as ManagerDashboard} />
      )}
      {data && audience === "employee" && (
        <EmployeeView m={data.metrics as unknown as EmployeeDashboard} />
      )}
    </div>
  );
}
