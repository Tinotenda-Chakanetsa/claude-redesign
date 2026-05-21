import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LifeBuoy, Lock } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { hrCasesService } from "@/services/hrCases";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { HRCase } from "@/types";
import {
  WORK_STATUS_OPTIONS,
  caseStatusTone,
  fmtDateTime,
  priorityTone,
} from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

const OPEN_STATUSES = new Set(["open", "in_progress", "on_hold"]);

export default function CaseDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const canManage = useAuthStore((s) => s.hasPermission)("helpdesk.manage");

  const [comment, setComment] = useState("");
  const [internal, setInternal] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [resolution, setResolution] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["hr-cases", "case", id],
    queryFn: () => hrCasesService.case(id),
    enabled: Boolean(id),
  });

  function applied(updated: HRCase) {
    queryClient.setQueryData(["hr-cases", "case", id], updated);
    queryClient.invalidateQueries({ queryKey: ["hr-cases", "cases"] });
  }

  const mutation = useMutation({
    mutationFn: (task: Promise<HRCase>) => task,
    onSuccess: applied,
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  const commentMutation = useMutation({
    mutationFn: () => hrCasesService.addComment(id, comment.trim(), internal),
    onSuccess: () => {
      setComment("");
      setInternal(false);
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ["hr-cases", "case", id] });
    },
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  function act(task: Promise<HRCase>) {
    setActionError(null);
    mutation.mutate(task);
  }

  if (isLoading) return <PageLoader label="Loading case…" />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/hr-cases")}>
          <ArrowLeft className="h-4 w-4" />
          Back to HR Cases
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={LifeBuoy}
              title="Case not available"
              description={getErrorMessage(error, "This case could not be loaded.")}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const c = data;
  const busy = mutation.isPending;
  const isOpen = OPEN_STATUSES.has(c.status);

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/hr-cases")}>
        <ArrowLeft className="h-4 w-4" />
        Back to HR Cases
      </Button>

      {/* Header */}
      <Card>
        <CardBody className="space-y-3 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold">{c.subject}</h1>
            <Badge tone={caseStatusTone(c.status)}>{c.status_display}</Badge>
            <Badge tone={priorityTone(c.priority)}>{c.priority_display}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {c.reference} · raised by {c.raised_by_name}
            {c.category_name ? ` · ${c.category_name}` : ""}
          </p>

          {canManage && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              {isOpen && (
                <>
                  <div className="w-40">
                    <Select
                      options={WORK_STATUS_OPTIONS}
                      value={
                        WORK_STATUS_OPTIONS.some((o) => o.value === c.status)
                          ? c.status
                          : "open"
                      }
                      disabled={busy}
                      onChange={(e) =>
                        act(hrCasesService.changeStatus(c.id, e.target.value))
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      setActionError(null);
                      setResolveOpen(true);
                    }}
                  >
                    Resolve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => act(hrCasesService.lifecycle(c.id, "cancel"))}
                  >
                    Cancel
                  </Button>
                </>
              )}
              {c.status === "resolved" && (
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => act(hrCasesService.lifecycle(c.id, "close"))}
                >
                  Close
                </Button>
              )}
              {(c.status === "resolved" || c.status === "closed") && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => act(hrCasesService.lifecycle(c.id, "reopen"))}
                >
                  Reopen
                </Button>
              )}
              {userId && c.assigned_to !== userId && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => act(hrCasesService.assign(c.id, userId))}
                >
                  Assign to me
                </Button>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {actionError && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {actionError}
        </p>
      )}

      {/* Details */}
      <Card>
        <CardHeader title="Case details" />
        <CardBody>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Assigned to" value={c.assigned_to_name} />
            <Field label="SLA due" value={fmtDateTime(c.sla_due_at)} />
            <Field label="Raised" value={fmtDateTime(c.created_at)} />
            <Field label="Resolved" value={fmtDateTime(c.resolved_at)} />
            <Field label="Closed" value={fmtDateTime(c.closed_at)} />
            <Field label="Resolution notes" value={c.resolution_notes} />
          </dl>
          {c.description && (
            <p className="mt-4 whitespace-pre-wrap border-t border-border pt-4 text-sm">
              {c.description}
            </p>
          )}
        </CardBody>
      </Card>

      {/* Comments */}
      <Card>
        <CardHeader title="Comments" description={`${c.comments.length} comment(s)`} />
        <CardBody className="space-y-4">
          {c.comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No comments yet.</p>
          ) : (
            <ul className="space-y-2">
              {c.comments.map((cm) => (
                <li
                  key={cm.id}
                  className={
                    "rounded-lg border px-3 py-2 " +
                    (cm.is_internal
                      ? "border-warning/40 bg-warning/5"
                      : "border-border")
                  }
                >
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {cm.author_name ?? "System"}
                    </span>
                    {cm.is_internal && (
                      <span className="inline-flex items-center gap-1 text-warning">
                        <Lock className="h-3 w-3" />
                        Internal
                      </span>
                    )}
                    <span>· {fmtDateTime(cm.created_at)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{cm.body}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-2 border-t border-border pt-4">
            <Textarea
              label="Add a comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="flex items-center justify-between">
              {canManage ? (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={internal}
                    onChange={(e) => setInternal(e.target.checked)}
                    className="h-4 w-4 rounded border-input"
                  />
                  Internal note (hidden from the raiser)
                </label>
              ) : (
                <span />
              )}
              <Button
                loading={commentMutation.isPending}
                disabled={!comment.trim()}
                onClick={() => commentMutation.mutate()}
              >
                Comment
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Resolve modal */}
      <Modal
        open={resolveOpen}
        onClose={() => setResolveOpen(false)}
        title="Resolve case"
        description="Record how the case was resolved."
        footer={
          <>
            <Button
              variant="outline"
              type="button"
              onClick={() => setResolveOpen(false)}
            >
              Cancel
            </Button>
            <Button
              loading={busy}
              onClick={() => {
                act(hrCasesService.resolve(c.id, resolution));
                setResolveOpen(false);
                setResolution("");
              }}
            >
              Resolve
            </Button>
          </>
        }
      >
        <Textarea
          label="Resolution notes"
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
        />
      </Modal>
    </div>
  );
}
