import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardX } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { onboardingService } from "@/services/onboarding";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { OnboardingProgramme, OnboardingTask } from "@/types";
import {
  TASK_STATUS_OPTIONS,
  fmtDate,
  programmeStatusTone,
  taskStatusTone,
} from "./labels";

const RESOLVED = new Set(["completed", "skipped"]);

export default function ProgrammeDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canManage = useAuthStore((s) => s.hasPermission)("onboarding.manage");

  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["onboarding", "programme", id],
    queryFn: () => onboardingService.programme(id),
    enabled: Boolean(id),
  });
  const meQuery = useQuery({
    queryKey: ["employee", "me"],
    queryFn: () => employeesService.me(),
    retry: false,
  });

  function onUpdated(programme: OnboardingProgramme) {
    queryClient.setQueryData(["onboarding", "programme", id], programme);
    queryClient.invalidateQueries({ queryKey: ["onboarding", "programmes"] });
    queryClient.invalidateQueries({ queryKey: ["onboarding", "dashboard"] });
  }

  const cancelMutation = useMutation({
    mutationFn: () => onboardingService.cancelProgramme(id),
    onSuccess: onUpdated,
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  const taskMutation = useMutation({
    mutationFn: (vars: { taskId: string; status: string }) =>
      onboardingService.setTaskStatus(vars.taskId, vars.status),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ["onboarding", "programme", id] });
      queryClient.invalidateQueries({ queryKey: ["onboarding", "dashboard"] });
    },
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  if (isLoading) return <PageLoader label="Loading programme…" />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/onboarding")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Onboarding
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={ClipboardX}
              title="Programme not available"
              description={getErrorMessage(error, "This programme could not be loaded.")}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const p = data;
  const meId = meQuery.data?.id;
  const isSubject = meId != null && p.employee === meId;
  const tasks = [...p.tasks].sort((a, b) => a.sequence - b.sequence);
  const resolved = tasks.filter((t) => RESOLVED.has(t.status)).length;
  const percent = tasks.length ? Math.round((resolved / tasks.length) * 100) : 0;
  const canCancel =
    canManage && (p.status === "in_progress" || p.status === "not_started");

  function canEditTask(task: OnboardingTask): boolean {
    return canManage || isSubject || (meId != null && task.assigned_to === meId);
  }

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/onboarding")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Onboarding
      </Button>

      {/* Header */}
      <Card>
        <CardBody className="flex flex-wrap items-start justify-between gap-4 pt-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold">{p.employee_name}</h1>
              <Badge tone="info">{p.programme_type_display}</Badge>
              <Badge tone={programmeStatusTone(p.status)}>{p.status_display}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {p.template_name ?? "No template"} · starts {fmtDate(p.start_date)}
            </p>
          </div>
          {canCancel && (
            <Button
              variant="outline"
              size="sm"
              loading={cancelMutation.isPending}
              onClick={() => {
                setActionError(null);
                cancelMutation.mutate();
              }}
            >
              Cancel programme
            </Button>
          )}
        </CardBody>
      </Card>

      {actionError && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {actionError}
        </p>
      )}

      {/* Progress */}
      <Card>
        <CardHeader
          title="Progress"
          description={`${resolved} of ${tasks.length} tasks resolved`}
        />
        <CardBody>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{percent}% complete</p>
        </CardBody>
      </Card>

      {/* Tasks */}
      <Card>
        <CardHeader title="Checklist" />
        <CardBody>
          {tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This programme has no tasks.
            </p>
          ) : (
            <ul className="space-y-2">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {task.sequence}. {task.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {task.owner_role_display}
                      {task.assigned_to_name ? ` · ${task.assigned_to_name}` : ""}
                      {task.due_date ? ` · due ${fmtDate(task.due_date)}` : ""}
                    </p>
                  </div>
                  {canEditTask(task) ? (
                    <div className="w-44">
                      <Select
                        options={TASK_STATUS_OPTIONS}
                        value={task.status}
                        disabled={taskMutation.isPending}
                        onChange={(e) =>
                          taskMutation.mutate({
                            taskId: task.id,
                            status: e.target.value,
                          })
                        }
                      />
                    </div>
                  ) : (
                    <Badge tone={taskStatusTone(task.status)}>
                      {task.status_display}
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
