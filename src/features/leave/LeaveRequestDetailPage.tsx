import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarX,
  Check,
  CircleDot,
  Send,
  X,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { PageLoader } from "@/components/ui/Spinner";
import { leaveService } from "@/services/leave";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { LeaveApproval, LeaveRequest } from "@/types";
import { approvalTone, fmtDate, leaveStatusTone, portionLabel } from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

/** One row in the approval timeline. */
function ApprovalRow({ approval }: { approval: LeaveApproval }) {
  return (
    <li className="flex gap-3">
      <CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">
            {approval.label || approval.stage_display}
          </span>
          <Badge tone={approvalTone(approval.status)}>
            {approval.status_display}
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {approval.decided_by_name
            ? `${approval.decided_by_name} · ${fmtDate(approval.decided_at)}`
            : "Awaiting decision"}
        </p>
        {approval.comments && (
          <p className="mt-1 text-sm text-foreground">{approval.comments}</p>
        )}
      </div>
    </li>
  );
}

type DecisionKind = "approve" | "reject";

export default function LeaveRequestDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canApprove =
    hasPermission("leave.approve") ||
    hasPermission("leave.confirm") ||
    hasPermission("leave.view");

  const [decision, setDecision] = useState<DecisionKind | null>(null);
  const [comments, setComments] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["leave", "request", id],
    queryFn: () => leaveService.get(id),
    enabled: Boolean(id),
  });

  function onSettled(updated: LeaveRequest) {
    queryClient.setQueryData(["leave", "request", id], updated);
    queryClient.invalidateQueries({ queryKey: ["leave", "requests"] });
    queryClient.invalidateQueries({ queryKey: ["leave", "my-balances"] });
  }

  const submitMutation = useMutation({
    mutationFn: () => leaveService.submit(id),
    onSuccess: onSettled,
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: () => leaveService.cancel(id),
    onSuccess: onSettled,
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  const decideMutation = useMutation({
    mutationFn: (kind: DecisionKind) =>
      kind === "approve"
        ? leaveService.approve(id, comments)
        : leaveService.reject(id, comments),
    onSuccess: (updated) => {
      onSettled(updated);
      setDecision(null);
      setComments("");
    },
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  if (isLoading) return <PageLoader label="Loading leave request…" />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/leave")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Leave
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={CalendarX}
              title="Leave request not available"
              description={getErrorMessage(error, "This request could not be loaded.")}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const r = data;
  const busy =
    submitMutation.isPending ||
    cancelMutation.isPending ||
    decideMutation.isPending;
  const canDecide = canApprove && r.status === "pending";
  const canCancel = r.status === "pending" || r.status === "approved";

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/leave")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Leave
      </Button>

      {/* Header */}
      <Card>
        <CardBody className="flex flex-wrap items-start justify-between gap-4 pt-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: r.leave_type_colour || "#94a3b8" }}
              />
              <h1 className="text-lg font-semibold">{r.leave_type_name}</h1>
              <Badge tone={leaveStatusTone(r.status)}>{r.status_display}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {r.employee_name} · {fmtDate(r.start_date)} → {fmtDate(r.end_date)}
            </p>
            <p className="text-xs text-muted-foreground">
              {r.total_days} day{r.total_days === "1.00" ? "" : "s"}
              {r.current_stage_display ? ` · ${r.current_stage_display}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {r.is_editable && (
              <Button
                size="sm"
                loading={submitMutation.isPending}
                disabled={busy}
                onClick={() => {
                  setActionError(null);
                  submitMutation.mutate();
                }}
              >
                <Send className="h-4 w-4" />
                Submit
              </Button>
            )}
            {canDecide && (
              <>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setActionError(null);
                    setDecision("approve");
                  }}
                >
                  <Check className="h-4 w-4" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => {
                    setActionError(null);
                    setDecision("reject");
                  }}
                >
                  <X className="h-4 w-4" />
                  Reject
                </Button>
              </>
            )}
            {canCancel && (
              <Button
                size="sm"
                variant="outline"
                loading={cancelMutation.isPending}
                disabled={busy}
                onClick={() => {
                  setActionError(null);
                  cancelMutation.mutate();
                }}
              >
                Cancel request
              </Button>
            )}
          </div>
        </CardBody>
      </Card>

      {actionError && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {actionError}
        </p>
      )}

      {/* Details */}
      <Card>
        <CardHeader title="Request details" />
        <CardBody>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Employee" value={r.employee_name} />
            <Field label="Leave type" value={r.leave_type_name} />
            <Field label="Total days" value={r.total_days} />
            <Field label="Start date" value={fmtDate(r.start_date)} />
            <Field label="End date" value={fmtDate(r.end_date)} />
            <Field label="Start portion" value={portionLabel(r.start_portion)} />
            <Field label="End portion" value={portionLabel(r.end_portion)} />
            <Field label="Submitted" value={fmtDate(r.submitted_at)} />
            <Field label="Decided" value={fmtDate(r.decided_at)} />
            <Field label="Contact during leave" value={r.contact_during_leave} />
            <Field label="Reason" value={r.reason} />
            <Field label="Decision note" value={r.decision_note} />
          </dl>
        </CardBody>
      </Card>

      {/* Approval timeline */}
      <Card>
        <CardHeader title="Approval timeline" />
        <CardBody>
          {r.approvals.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No approval stages — this request has not entered the workflow yet.
            </p>
          ) : (
            <ul className="space-y-4">
              {[...r.approvals]
                .sort((a, b) => a.sequence - b.sequence)
                .map((a) => (
                  <ApprovalRow key={a.id} approval={a} />
                ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* Decision modal */}
      <Modal
        open={decision !== null}
        onClose={() => setDecision(null)}
        title={decision === "approve" ? "Approve leave request" : "Reject leave request"}
        description={
          decision === "approve"
            ? "Approve the current stage of this request."
            : "Reject this request — a reason is recommended."
        }
        footer={
          <>
            <Button
              variant="outline"
              type="button"
              onClick={() => setDecision(null)}
            >
              Cancel
            </Button>
            <Button
              variant={decision === "reject" ? "danger" : "primary"}
              loading={decideMutation.isPending}
              onClick={() => decision && decideMutation.mutate(decision)}
            >
              {decision === "approve" ? "Approve" : "Reject"}
            </Button>
          </>
        }
      >
        <Textarea
          label="Comments"
          placeholder="Optional — visible in the approval timeline."
          value={comments}
          onChange={(e) => setComments(e.target.value)}
        />
      </Modal>
    </div>
  );
}
