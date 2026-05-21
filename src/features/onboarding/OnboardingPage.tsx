import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Plus, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { onboardingService } from "@/services/onboarding";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { ChecklistTemplate, OnboardingProgrammeListItem } from "@/types";
import { StartProgrammeModal } from "./StartProgrammeModal";
import { TemplateFormModal } from "./TemplateFormModal";
import { TemplateTasksModal } from "./TemplateTasksModal";
import {
  PROGRAMME_TYPE_OPTIONS,
  fmtDate,
  programmeStatusTone,
} from "./labels";

type Tab = "programmes" | "templates";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission("onboarding.manage");
  const canView = hasPermission("onboarding.view");

  const [tab, setTab] = useState<Tab>("programmes");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [starting, setStarting] = useState(false);
  const [newTemplate, setNewTemplate] = useState(false);
  const [tasksFor, setTasksFor] = useState<ChecklistTemplate | null>(null);

  useEffect(() => setPage(1), [type, status]);

  const dashboardQuery = useQuery({
    queryKey: ["onboarding", "dashboard"],
    queryFn: () => onboardingService.dashboard(),
    enabled: canView,
  });
  const programmesQuery = useQuery({
    queryKey: ["onboarding", "programmes", { type, status, page }],
    queryFn: () =>
      onboardingService.programmes({
        programme_type: type || undefined,
        status: status || undefined,
        page,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === "programmes",
  });
  const templatesQuery = useQuery({
    queryKey: ["onboarding", "templates"],
    queryFn: () => onboardingService.templates(),
    enabled: tab === "templates",
  });

  // Keep the open tasks modal in sync after a task line changes.
  useEffect(() => {
    if (tasksFor) {
      const fresh = templatesQuery.data?.find((t) => t.id === tasksFor.id);
      if (fresh && fresh !== tasksFor) setTasksFor(fresh);
    }
  }, [templatesQuery.data, tasksFor]);

  const dash = dashboardQuery.data;

  const programmeColumns: Column<OnboardingProgrammeListItem>[] = [
    { key: "employee", header: "Employee", render: (p) => p.employee_name },
    {
      key: "type",
      header: "Type",
      render: (p) => (p.programme_type === "offboarding" ? "Offboarding" : "Onboarding"),
    },
    { key: "start", header: "Start date", render: (p) => fmtDate(p.start_date) },
    {
      key: "target",
      header: "Target",
      render: (p) => fmtDate(p.target_completion_date),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <Badge tone={programmeStatusTone(p.status)}>{p.status_display}</Badge>
      ),
    },
  ];

  const templateColumns: Column<ChecklistTemplate>[] = [
    { key: "name", header: "Name", render: (t) => t.name },
    {
      key: "type",
      header: "Type",
      render: (t) => t.programme_type_display,
    },
    { key: "tasks", header: "Tasks", render: (t) => t.task_count },
    {
      key: "default",
      header: "Default",
      render: (t) => (t.is_default ? <Badge tone="info">Default</Badge> : "—"),
    },
    {
      key: "active",
      header: "Status",
      render: (t) => (
        <Badge tone={t.is_active ? "success" : "neutral"}>
          {t.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const programmes = programmesQuery.data;
  const totalPages = programmes?.total_pages ?? 1;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Onboarding"
        description="Onboarding and offboarding programmes and their checklists."
        action={
          canManage ? (
            <Button
              onClick={() =>
                tab === "programmes" ? setStarting(true) : setNewTemplate(true)
              }
            >
              <Plus className="h-4 w-4" />
              {tab === "programmes" ? "Start programme" : "New template"}
            </Button>
          ) : undefined
        }
      />

      {canView && dash && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard label="Active onboarding" value={dash.active_onboarding} />
          <MetricCard label="Active offboarding" value={dash.active_offboarding} />
          <MetricCard label="Completed" value={dash.completed_programmes} />
          <MetricCard label="Open tasks" value={dash.open_tasks} />
          <MetricCard label="Overdue tasks" value={dash.overdue_tasks} />
        </div>
      )}

      <Card>
        <CardBody className="space-y-4 pt-5">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-border">
            {(
              [
                ["programmes", "Programmes"],
                ["templates", "Checklist templates"],
              ] as [Tab, string][]
            ).map(([key, label]) => (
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

          {tab === "programmes" ? (
            <>
              <div className="flex flex-wrap gap-3">
                <div className="w-44">
                  <Select
                    options={[
                      { value: "", label: "All types" },
                      ...PROGRAMME_TYPE_OPTIONS,
                    ]}
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  />
                </div>
                <div className="w-44">
                  <Select
                    options={STATUS_OPTIONS}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  />
                </div>
              </div>

              {programmesQuery.isError ? (
                <EmptyState
                  icon={UserCheck}
                  title="Could not load programmes"
                  description={getErrorMessage(programmesQuery.error)}
                />
              ) : (
                <DataTable
                  columns={programmeColumns}
                  rows={programmes?.results ?? []}
                  rowKey={(p) => p.id}
                  loading={programmesQuery.isLoading}
                  onRowClick={(p) => navigate(`/onboarding/${p.id}`)}
                  empty={
                    <EmptyState
                      icon={UserCheck}
                      title="No programmes yet"
                      description="Start a programme to onboard or offboard an employee."
                    />
                  }
                />
              )}

              {programmes && programmes.count > 0 && (
                <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
                  <p className="text-muted-foreground">
                    {programmes.count} programme
                    {programmes.count === 1 ? "" : "s"} · page {page} of{" "}
                    {totalPages}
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
            </>
          ) : templatesQuery.isError ? (
            <EmptyState
              icon={UserCheck}
              title="Could not load templates"
              description={getErrorMessage(templatesQuery.error)}
            />
          ) : (
            <DataTable
              columns={templateColumns}
              rows={templatesQuery.data ?? []}
              rowKey={(t) => t.id}
              loading={templatesQuery.isLoading}
              onRowClick={(t) => setTasksFor(t)}
              empty={
                <EmptyState
                  icon={UserCheck}
                  title="No checklist templates"
                  description="Create a template to define onboarding tasks."
                />
              }
            />
          )}
        </CardBody>
      </Card>

      <StartProgrammeModal
        open={starting}
        onClose={() => setStarting(false)}
        onSuccess={() => {
          programmesQuery.refetch();
          dashboardQuery.refetch();
        }}
      />
      <TemplateFormModal
        open={newTemplate}
        onClose={() => setNewTemplate(false)}
        onSuccess={() => templatesQuery.refetch()}
      />
      <TemplateTasksModal
        template={tasksFor}
        canManage={canManage}
        onClose={() => setTasksFor(null)}
        onChanged={() => templatesQuery.refetch()}
      />
    </div>
  );
}
