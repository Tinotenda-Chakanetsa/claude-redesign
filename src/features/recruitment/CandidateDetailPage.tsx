import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarPlus, FileText, UserX } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { recruitmentService } from "@/services/recruitment";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { Offer } from "@/types";
import {
  EMPLOYMENT_TYPE_OPTIONS,
  INTERVIEW_MODE_OPTIONS,
  STAGE_OPTIONS,
  fmtDate,
  fmtDateTime,
  stageTone,
  statusTone,
} from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

/** Offer lifecycle actions available for a given status. */
function offerActions(status: string) {
  const map: Record<string, ("submit" | "approve" | "send" | "accept" | "decline" | "withdraw")[]> = {
    draft: ["submit", "withdraw"],
    pending_approval: ["approve", "withdraw"],
    approved: ["send", "withdraw"],
    sent: ["accept", "decline", "withdraw"],
  };
  return map[status] ?? [];
}

const ACTION_LABELS: Record<string, string> = {
  submit: "Submit for approval",
  approve: "Approve",
  send: "Send to candidate",
  accept: "Mark accepted",
  decline: "Mark declined",
  withdraw: "Withdraw",
};

export default function CandidateDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const canManage = useAuthStore((s) => s.hasPermission)("recruitment.manage");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["recruitment", "candidate", id],
    queryFn: () => recruitmentService.candidate(id),
    enabled: Boolean(id),
  });

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Advance-stage state.
  const [stage, setStage] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  // Modal state.
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [scoringId, setScoringId] = useState<string | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);

  async function run(task: Promise<unknown>, fail: string) {
    setBusy(true);
    setActionError(null);
    try {
      await task;
      await refetch();
    } catch (err) {
      setActionError(getErrorMessage(err, fail));
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <PageLoader label="Loading candidate…" />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/recruitment")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Recruitment
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={UserX}
              title="Candidate not available"
              description={getErrorMessage(error, "This candidate could not be loaded.")}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const c = data;
  const targetStage = stage || c.stage;

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/recruitment")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Recruitment
      </Button>

      {/* Header */}
      <Card>
        <CardBody className="flex flex-wrap items-start justify-between gap-4 pt-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold">{c.full_name}</h1>
              <Badge tone={stageTone(c.stage)}>{c.stage_display}</Badge>
              {c.linked_employee && <Badge tone="success">Hired employee</Badge>}
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {c.posting_title ?? "No posting"} · {c.email}
            </p>
            {c.rejection_reason && (
              <p className="mt-1 text-xs text-danger">
                Rejected: {c.rejection_reason}
              </p>
            )}
          </div>
          {canManage && c.stage === "hired" && !c.linked_employee && (
            <Button
              loading={busy}
              onClick={() =>
                run(
                  recruitmentService.convertCandidate(c.id),
                  "Unable to convert this candidate.",
                )
              }
            >
              Convert to employee
            </Button>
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
        <CardHeader title="Candidate details" />
        <CardBody>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Email" value={c.email} />
            <Field label="Phone" value={c.phone} />
            <Field label="Source" value={c.source} />
            <Field
              label="Rating"
              value={c.rating != null ? `${c.rating}/5` : "—"}
            />
            <Field label="Applied" value={fmtDate(c.applied_at)} />
            <Field label="Posting" value={c.posting_title} />
            <Field label="Summary" value={c.summary} />
            <Field label="Notes" value={c.notes} />
          </dl>
        </CardBody>
      </Card>

      {/* Pipeline */}
      {canManage && (
        <Card>
          <CardHeader
            title="Pipeline stage"
            description="Move the candidate forward, or reject with a reason."
          />
          <CardBody className="space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-56">
                <Select
                  label="Stage"
                  options={STAGE_OPTIONS}
                  value={targetStage}
                  onChange={(e) => setStage(e.target.value)}
                />
              </div>
              {targetStage === "rejected" && (
                <div className="min-w-[220px] flex-1">
                  <Input
                    label="Rejection reason"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                </div>
              )}
              <Button
                loading={busy}
                disabled={targetStage === c.stage}
                onClick={() =>
                  run(
                    recruitmentService.advanceCandidate(
                      c.id,
                      targetStage,
                      rejectReason || undefined,
                    ),
                    "Unable to move the candidate.",
                  )
                }
              >
                Update stage
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Interviews */}
      <Card>
        <CardHeader
          title="Interviews"
          description={`${c.interviews.length} scheduled`}
          action={
            canManage ? (
              <Button size="sm" variant="outline" onClick={() => setInterviewOpen(true)}>
                <CalendarPlus className="h-4 w-4" />
                Schedule
              </Button>
            ) : undefined
          }
        />
        <CardBody>
          {c.interviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">No interviews scheduled.</p>
          ) : (
            <ul className="space-y-2">
              {c.interviews.map((iv) => (
                <li
                  key={iv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {fmtDateTime(iv.scheduled_at)}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {iv.mode}
                        {iv.location ? ` · ${iv.location}` : ""}
                      </span>
                    </p>
                    {iv.score != null && (
                      <p className="text-xs text-muted-foreground">
                        Score {iv.score}/5
                        {iv.feedback ? ` · ${iv.feedback}` : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={statusTone(iv.status)}>{iv.status_display}</Badge>
                    {canManage && iv.status === "scheduled" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setScoringId(iv.id)}
                      >
                        Record score
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* Offer */}
      <Card>
        <CardHeader
          title="Offer"
          action={
            canManage && !c.offer ? (
              <Button size="sm" variant="outline" onClick={() => setOfferOpen(true)}>
                Create offer
              </Button>
            ) : undefined
          }
        />
        <CardBody>
          {c.offer ? (
            <OfferPanel
              offer={c.offer}
              canManage={canManage}
              busy={busy}
              onAction={(action) =>
                run(
                  recruitmentService.offerAction(c.offer!.id, action),
                  "Unable to update the offer.",
                )
              }
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              No offer has been created for this candidate.
            </p>
          )}
        </CardBody>
      </Card>

      {/* Documents */}
      <Card>
        <CardHeader title="Documents" />
        <CardBody>
          {c.documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No documents uploaded for this candidate.
            </p>
          ) : (
            <ul className="space-y-2">
              {c.documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium capitalize">
                    {doc.doc_type.replace(/_/g, " ")}
                  </span>
                  {doc.description && (
                    <span className="text-muted-foreground">· {doc.description}</span>
                  )}
                  {doc.file && (
                    <a
                      href={doc.file}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto text-primary hover:underline"
                    >
                      Open
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <InterviewModal
        open={interviewOpen}
        candidateId={c.id}
        onClose={() => setInterviewOpen(false)}
        onSuccess={() => refetch()}
      />
      <ScoreModal
        interviewId={scoringId}
        onClose={() => setScoringId(null)}
        onSuccess={() => refetch()}
      />
      <OfferModal
        open={offerOpen}
        candidateId={c.id}
        onClose={() => setOfferOpen(false)}
        onSuccess={() => refetch()}
      />
    </div>
  );
}

/* --- Offer panel --------------------------------------------------------- */

function OfferPanel({
  offer,
  canManage,
  busy,
  onAction,
}: {
  offer: Offer;
  canManage: boolean;
  busy: boolean;
  onAction: (
    action: "submit" | "approve" | "send" | "accept" | "decline" | "withdraw",
  ) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={statusTone(offer.status)}>{offer.status_display}</Badge>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Job title" value={offer.job_title} />
        <Field
          label="Salary"
          value={
            offer.salary ? `${offer.currency} ${offer.salary}`.trim() : "—"
          }
        />
        <Field label="Start date" value={fmtDate(offer.start_date)} />
        <Field label="Expiry date" value={fmtDate(offer.expiry_date)} />
        <Field label="Sent" value={fmtDate(offer.sent_at)} />
        <Field label="Decided" value={fmtDate(offer.decided_at)} />
        <Field label="Notes" value={offer.notes} />
      </dl>
      {canManage && offerActions(offer.status).length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {offerActions(offer.status).map((action) => (
            <Button
              key={action}
              size="sm"
              variant={action === "withdraw" || action === "decline" ? "outline" : "primary"}
              loading={busy}
              onClick={() => onAction(action)}
            >
              {ACTION_LABELS[action]}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/* --- Modals -------------------------------------------------------------- */

function InterviewModal({
  open,
  candidateId,
  onClose,
  onSuccess,
}: {
  open: boolean;
  candidateId: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [scheduledAt, setScheduledAt] = useState("");
  const [mode, setMode] = useState("in_person");
  const [location, setLocation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError(null);
    if (!scheduledAt) return setError("Pick a date and time.");
    setSaving(true);
    try {
      await recruitmentService.createInterview({
        candidate: candidateId,
        scheduled_at: scheduledAt,
        mode,
        location,
      });
      setScheduledAt("");
      setLocation("");
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to schedule the interview."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule interview"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Schedule
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Date & time"
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
        />
        <Select
          label="Mode"
          options={INTERVIEW_MODE_OPTIONS}
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        />
        <Input
          label="Location / link"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

function ScoreModal({
  interviewId,
  onClose,
  onSuccess,
}: {
  interviewId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [score, setScore] = useState("3");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!interviewId) return;
    setError(null);
    setSaving(true);
    try {
      await recruitmentService.scoreInterview(
        interviewId,
        Number(score),
        feedback,
      );
      setScore("3");
      setFeedback("");
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to record the score."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={interviewId !== null}
      onClose={onClose}
      title="Record interview score"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Save score
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="Score"
          options={[1, 2, 3, 4, 5].map((n) => ({
            value: String(n),
            label: `${n} / 5`,
          }))}
          value={score}
          onChange={(e) => setScore(e.target.value)}
        />
        <Textarea
          label="Feedback"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

function OfferModal({
  open,
  candidateId,
  onClose,
  onSuccess,
}: {
  open: boolean;
  candidateId: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [jobTitle, setJobTitle] = useState("");
  const [salary, setSalary] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [employmentType, setEmploymentType] = useState("full_time");
  const [startDate, setStartDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError(null);
    if (!jobTitle.trim()) return setError("A job title is required.");
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        candidate: candidateId,
        job_title: jobTitle.trim(),
        currency,
        employment_type: employmentType,
        notes,
      };
      if (salary) payload.salary = salary;
      if (startDate) payload.start_date = startDate;
      if (expiryDate) payload.expiry_date = expiryDate;
      await recruitmentService.createOffer(payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to create the offer."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create offer"
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Create
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input
          label="Job title"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Salary"
            type="number"
            value={salary}
            onChange={(e) => setSalary(e.target.value)}
          />
          <Input
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          />
          <Select
            label="Employment type"
            options={EMPLOYMENT_TYPE_OPTIONS}
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
          />
          <Input
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="Expiry date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />
        </div>
        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
