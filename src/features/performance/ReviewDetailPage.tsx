import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ClipboardX, Trash2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { performanceService } from "@/services/performance";
import { getErrorMessage } from "@/services/apiClient";
import type { PerformanceReview } from "@/types";
import { fmtDate, statusTone } from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-sm">{value || "—"}</dd>
    </div>
  );
}

const RATING_OPTIONS = [1, 2, 3, 4, 5].map((n) => ({
  value: String(n),
  label: `${n} / 5`,
}));

export default function ReviewDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [competency, setCompetency] = useState("");
  const [rating, setRating] = useState("3");
  const [comment, setComment] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["performance", "review", id],
    queryFn: () => performanceService.review(id),
    enabled: Boolean(id),
  });

  function invalidate(updated?: PerformanceReview) {
    if (updated) queryClient.setQueryData(["performance", "review", id], updated);
    queryClient.invalidateQueries({ queryKey: ["performance", "review", id] });
    queryClient.invalidateQueries({ queryKey: ["performance", "reviews"] });
  }

  const lifecycleMutation = useMutation({
    mutationFn: (action: "submit" | "acknowledge" | "complete") =>
      performanceService.reviewAction(id, action),
    onSuccess: (updated) => invalidate(updated),
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  const addItemMutation = useMutation({
    mutationFn: () =>
      performanceService.createReviewItem({
        review: id,
        competency: competency.trim(),
        rating: Number(rating),
        comment,
        sequence: (data?.items.length ?? 0) + 1,
      }),
    onSuccess: () => {
      setCompetency("");
      setComment("");
      setRating("3");
      setActionError(null);
      invalidate();
    },
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  const removeItemMutation = useMutation({
    mutationFn: (itemId: string) => performanceService.removeReviewItem(itemId),
    onSuccess: () => invalidate(),
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  if (isLoading) return <PageLoader label="Loading review…" />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/performance")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Performance
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={ClipboardX}
              title="Review not available"
              description={getErrorMessage(error, "This review could not be loaded.")}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const r = data;
  const editable = r.status === "draft";
  const busy = lifecycleMutation.isPending;
  const items = [...r.items].sort((a, b) => a.sequence - b.sequence);

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/performance")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Performance
      </Button>

      {/* Header */}
      <Card>
        <CardBody className="flex flex-wrap items-start justify-between gap-4 pt-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold">{r.employee_name}</h1>
              <Badge tone="info">{r.review_type_display}</Badge>
              <Badge tone={statusTone(r.status)}>{r.status_display}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {r.cycle_name} · reviewer {r.reviewer_name ?? "—"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {r.status === "draft" && (
              <Button
                size="sm"
                loading={busy}
                onClick={() => {
                  setActionError(null);
                  lifecycleMutation.mutate("submit");
                }}
              >
                Submit
              </Button>
            )}
            {r.status === "submitted" && (
              <Button
                size="sm"
                loading={busy}
                onClick={() => {
                  setActionError(null);
                  lifecycleMutation.mutate("acknowledge");
                }}
              >
                Acknowledge
              </Button>
            )}
            {r.status === "acknowledged" && (
              <Button
                size="sm"
                loading={busy}
                onClick={() => {
                  setActionError(null);
                  lifecycleMutation.mutate("complete");
                }}
              >
                Complete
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

      {/* Summary */}
      <Card>
        <CardHeader title="Review" />
        <CardBody>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Overall rating" value={r.overall_rating} />
            <Field label="Submitted" value={fmtDate(r.submitted_at)} />
            <Field label="Summary" value={r.summary} />
            <Field label="Acknowledged" value={fmtDate(r.acknowledged_at)} />
            <Field label="Strengths" value={r.strengths} />
            <Field label="Areas for improvement" value={r.areas_for_improvement} />
          </dl>
        </CardBody>
      </Card>

      {/* Competency items */}
      <Card>
        <CardHeader title="Competency ratings" />
        <CardBody className="space-y-4">
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No competency ratings recorded.
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {item.competency}
                      {item.rating != null && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          {item.rating}/5
                        </span>
                      )}
                    </p>
                    {item.comment && (
                      <p className="text-xs text-muted-foreground">{item.comment}</p>
                    )}
                  </div>
                  {editable && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={removeItemMutation.isPending}
                      aria-label="Remove item"
                      onClick={() => removeItemMutation.mutate(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {editable && (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-sm font-medium">Add a competency rating</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Competency"
                  value={competency}
                  onChange={(e) => setCompetency(e.target.value)}
                />
                <Select
                  label="Rating"
                  options={RATING_OPTIONS}
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                />
              </div>
              <Textarea
                label="Comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <Button
                loading={addItemMutation.isPending}
                disabled={!competency.trim()}
                onClick={() => addItemMutation.mutate()}
              >
                Add rating
              </Button>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
