import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Download,
  FileX,
  Upload,
  X,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { FileInput } from "@/components/ui/FileInput";
import { PageLoader } from "@/components/ui/Spinner";
import { documentsService } from "@/services/documents";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { Document } from "@/types";
import { documentStatusTone, fmtDate, fmtFileSize } from "./labels";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "—"}</dd>
    </div>
  );
}

type DecisionKind = "approve" | "reject";

export default function DocumentDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canApprove = hasPermission("documents.approve");
  const canManage = hasPermission("documents.manage");

  const [decision, setDecision] = useState<DecisionKind | null>(null);
  const [note, setNote] = useState("");
  const [versionOpen, setVersionOpen] = useState(false);
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [versionNotes, setVersionNotes] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["document", id],
    queryFn: () => documentsService.get(id),
    enabled: Boolean(id),
  });

  const meQuery = useQuery({
    queryKey: ["employee", "me"],
    queryFn: () => employeesService.me(),
    retry: false,
  });

  function onSettled(updated: Document) {
    queryClient.setQueryData(["document", id], updated);
    queryClient.invalidateQueries({ queryKey: ["documents"] });
  }

  const decideMutation = useMutation({
    mutationFn: (kind: DecisionKind) =>
      kind === "approve"
        ? documentsService.approve(id, note)
        : documentsService.reject(id, note),
    onSuccess: (updated) => {
      onSettled(updated);
      setDecision(null);
      setNote("");
    },
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  const versionMutation = useMutation({
    mutationFn: () =>
      documentsService.uploadVersion(id, versionFile as File, versionNotes),
    onSuccess: (updated) => {
      onSettled(updated);
      setVersionOpen(false);
      setVersionFile(null);
      setVersionNotes("");
    },
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  async function download(version?: number) {
    setActionError(null);
    try {
      const result = await documentsService.download(id, version);
      window.open(result.url, "_blank", "noopener");
    } catch (err) {
      setActionError(getErrorMessage(err, "Unable to download this file."));
    }
  }

  if (isLoading) return <PageLoader label="Loading document…" />;

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/documents")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Documents
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={FileX}
              title="Document not available"
              description={getErrorMessage(error, "This document could not be loaded.")}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const d = data;
  const canEdit = canManage || (meQuery.data?.id === d.employee);
  const canDecide = canApprove && d.status === "pending";
  const busy = decideMutation.isPending || versionMutation.isPending;

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/documents")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Documents
      </Button>

      {/* Header */}
      <Card>
        <CardBody className="flex flex-wrap items-start justify-between gap-4 pt-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold">{d.title}</h1>
              <Badge tone={documentStatusTone(d.status)}>{d.status_display}</Badge>
              {d.is_confidential && <Badge tone="warning">Confidential</Badge>}
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {d.category_name} · {d.employee_name}
            </p>
            <p className="text-xs text-muted-foreground">
              {d.version_count} version{d.version_count === 1 ? "" : "s"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {d.current_version && (
              <Button size="sm" variant="outline" onClick={() => download()}>
                <Download className="h-4 w-4" />
                Download
              </Button>
            )}
            {canEdit && (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setActionError(null);
                  setVersionOpen(true);
                }}
              >
                <Upload className="h-4 w-4" />
                New version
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
        <CardHeader title="Details" />
        <CardBody>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Employee" value={d.employee_name} />
            <Field label="Category" value={d.category_name} />
            <Field label="Status" value={d.status_display} />
            <Field label="Issue date" value={fmtDate(d.issue_date)} />
            <Field label="Expiry date" value={fmtDate(d.expiry_date)} />
            <Field label="Reviewed by" value={d.reviewed_by_name} />
            <Field label="Reviewed at" value={fmtDate(d.reviewed_at)} />
            <Field label="Review note" value={d.review_note} />
            <Field label="Description" value={d.description} />
          </dl>
        </CardBody>
      </Card>

      {/* Version history */}
      <Card>
        <CardHeader title="Version history" />
        <CardBody>
          {d.versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No file versions have been uploaded.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Version</th>
                    <th className="px-3 py-2 font-medium">File</th>
                    <th className="px-3 py-2 font-medium">Size</th>
                    <th className="px-3 py-2 font-medium">Uploaded by</th>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {[...d.versions]
                    .sort((a, b) => b.version_number - a.version_number)
                    .map((v) => (
                      <tr
                        key={v.id}
                        className="border-b border-border last:border-0"
                      >
                        <td className="px-3 py-2.5">
                          <span className="inline-flex items-center gap-2">
                            v{v.version_number}
                            {v.is_current && (
                              <Badge tone="success">Current</Badge>
                            )}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">{v.original_filename}</td>
                        <td className="px-3 py-2.5">{fmtFileSize(v.file_size)}</td>
                        <td className="px-3 py-2.5">
                          {v.uploaded_by_name ?? "—"}
                        </td>
                        <td className="px-3 py-2.5">{fmtDate(v.created_at)}</td>
                        <td className="px-3 py-2.5 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => download(v.version_number)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Decision modal */}
      <Modal
        open={decision !== null}
        onClose={() => setDecision(null)}
        title={decision === "approve" ? "Approve document" : "Reject document"}
        description={
          decision === "approve"
            ? "Mark this document as approved."
            : "Reject this document — a reason is recommended."
        }
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setDecision(null)}>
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
          label="Note"
          placeholder="Optional — recorded on the document."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Modal>

      {/* New version modal */}
      <Modal
        open={versionOpen}
        onClose={() => setVersionOpen(false)}
        title="Upload new version"
        description="The new file becomes the current version; revisions re-open approval."
        footer={
          <>
            <Button
              variant="outline"
              type="button"
              onClick={() => setVersionOpen(false)}
            >
              Cancel
            </Button>
            <Button
              loading={versionMutation.isPending}
              disabled={!versionFile}
              onClick={() => versionMutation.mutate()}
            >
              Upload
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FileInput
            label="File"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onFileChange={setVersionFile}
          />
          <Textarea
            label="Notes"
            placeholder="Optional — what changed in this version."
            value={versionNotes}
            onChange={(e) => setVersionNotes(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
