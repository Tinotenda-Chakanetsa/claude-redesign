import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { ClipboardList, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useDebounced } from "@/hooks/useDebounced";
import { recruitmentService } from "@/services/recruitment";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { CandidateListItem, JobPosting, JobRequisition } from "@/types";
import { RequisitionFormModal } from "./RequisitionFormModal";
import { PostingFormModal } from "./PostingFormModal";
import { CandidateFormModal } from "./CandidateFormModal";
import { STAGE_OPTIONS, stageTone, statusTone } from "./labels";

type Tab = "requisitions" | "postings" | "candidates";

export default function RecruitmentPage() {
  const navigate = useNavigate();
  const canManage = useAuthStore((s) => s.hasPermission)("recruitment.manage");

  const [tab, setTab] = useState<Tab>("requisitions");
  const [searchInput, setSearchInput] = useState("");
  const [stage, setStage] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [approving, setApproving] = useState<string | null>(null);
  const search = useDebounced(searchInput, 300);

  useEffect(() => {
    setPage(1);
    setSearchInput("");
    setStage("");
  }, [tab]);
  useEffect(() => setPage(1), [search, stage]);

  const reqQuery = useQuery({
    queryKey: ["recruitment", "requisitions", { search, page }],
    queryFn: () => recruitmentService.requisitions({ search: search || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "requisitions",
  });
  const postQuery = useQuery({
    queryKey: ["recruitment", "postings", { search, page }],
    queryFn: () => recruitmentService.postings({ search: search || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "postings",
  });
  const candQuery = useQuery({
    queryKey: ["recruitment", "candidates", { search, stage, page }],
    queryFn: () =>
      recruitmentService.candidates({
        search: search || undefined,
        stage: stage || undefined,
        page,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === "candidates",
  });

  async function approve(id: string) {
    setApproving(id);
    try {
      await recruitmentService.approveRequisition(id);
      reqQuery.refetch();
    } catch (err) {
      window.alert(getErrorMessage(err, "Unable to approve this requisition."));
    } finally {
      setApproving(null);
    }
  }

  const reqColumns: Column<JobRequisition>[] = [
    { key: "reference", header: "Reference", render: (r) => r.reference },
    { key: "title", header: "Title", render: (r) => r.title },
    {
      key: "department",
      header: "Department",
      render: (r) => r.department_name ?? "—",
    },
    { key: "headcount", header: "Headcount", render: (r) => r.headcount },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge tone={statusTone(r.status)}>{r.status_display}</Badge>,
    },
    {
      key: "_actions",
      header: "",
      className: "text-right",
      render: (r) =>
        canManage && (r.status === "draft" || r.status === "on_hold") ? (
          <Button
            size="sm"
            variant="outline"
            loading={approving === r.id}
            onClick={() => approve(r.id)}
          >
            Approve
          </Button>
        ) : null,
    },
  ];

  const postColumns: Column<JobPosting>[] = [
    { key: "title", header: "Title", render: (p) => p.title },
    {
      key: "location",
      header: "Location",
      render: (p) => p.location_name ?? "—",
    },
    {
      key: "internal",
      header: "Visibility",
      render: (p) => (p.is_internal ? "Internal" : "External"),
    },
    {
      key: "candidates",
      header: "Candidates",
      render: (p) => p.candidate_count,
    },
    {
      key: "status",
      header: "Status",
      render: (p) => <Badge tone={statusTone(p.status)}>{p.status_display}</Badge>,
    },
  ];

  const candColumns: Column<CandidateListItem>[] = [
    { key: "name", header: "Candidate", render: (c) => c.full_name },
    {
      key: "posting",
      header: "Posting",
      render: (c) => c.posting_title ?? "—",
    },
    { key: "email", header: "Email", render: (c) => c.email },
    {
      key: "rating",
      header: "Rating",
      render: (c) => (c.rating != null ? `${c.rating}/5` : "—"),
    },
    {
      key: "stage",
      header: "Stage",
      render: (c) => <Badge tone={stageTone(c.stage)}>{c.stage_display}</Badge>,
    },
  ];

  const active =
    tab === "requisitions"
      ? reqQuery
      : tab === "postings"
        ? postQuery
        : candQuery;
  const data = active.data;
  const totalPages = data?.total_pages ?? 1;

  const newLabel =
    tab === "requisitions"
      ? "New requisition"
      : tab === "postings"
        ? "New posting"
        : "New candidate";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recruitment"
        description="Requisitions, postings and the candidate pipeline."
        action={
          canManage ? (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" />
              {newLabel}
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-border">
            {(
              [
                ["requisitions", "Requisitions"],
                ["postings", "Postings"],
                ["candidates", "Candidates"],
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

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search…"
              className="h-10 min-w-[220px] flex-1 rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {tab === "candidates" && (
              <div className="w-44">
                <Select
                  options={[{ value: "", label: "All stages" }, ...STAGE_OPTIONS]}
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                />
              </div>
            )}
          </div>

          {active.isError ? (
            <EmptyState
              icon={ClipboardList}
              title="Could not load recruitment data"
              description={getErrorMessage(active.error)}
            />
          ) : tab === "requisitions" ? (
            <DataTable
              columns={reqColumns}
              rows={reqQuery.data?.results ?? []}
              rowKey={(r) => r.id}
              loading={reqQuery.isLoading}
              empty={<EmptyTable label="requisitions" />}
            />
          ) : tab === "postings" ? (
            <DataTable
              columns={postColumns}
              rows={postQuery.data?.results ?? []}
              rowKey={(p) => p.id}
              loading={postQuery.isLoading}
              empty={<EmptyTable label="postings" />}
            />
          ) : (
            <DataTable
              columns={candColumns}
              rows={candQuery.data?.results ?? []}
              rowKey={(c) => c.id}
              loading={candQuery.isLoading}
              onRowClick={(c) => navigate(`/recruitment/candidates/${c.id}`)}
              empty={<EmptyTable label="candidates" />}
            />
          )}

          {data && data.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {data.count} record{data.count === 1 ? "" : "s"} · page {page} of{" "}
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
        </CardBody>
      </Card>

      <RequisitionFormModal
        open={creating && tab === "requisitions"}
        onClose={() => setCreating(false)}
        onSuccess={() => reqQuery.refetch()}
      />
      <PostingFormModal
        open={creating && tab === "postings"}
        onClose={() => setCreating(false)}
        onSuccess={() => postQuery.refetch()}
      />
      <CandidateFormModal
        open={creating && tab === "candidates"}
        onClose={() => setCreating(false)}
        onSuccess={() => candQuery.refetch()}
      />
    </div>
  );
}

function EmptyTable({ label }: { label: string }) {
  return (
    <EmptyState
      icon={ClipboardList}
      title={`No ${label} yet`}
      description={`Create a ${label.replace(/s$/, "")} to get started.`}
    />
  );
}
