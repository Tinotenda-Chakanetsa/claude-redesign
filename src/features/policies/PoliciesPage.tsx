import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { FileCheck2, Plus, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { policiesService } from "@/services/policies";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { Policy, PolicyAssignment } from "@/types";
import { PolicyFormModal } from "./PolicyFormModal";
import { PolicyDetailModal } from "./PolicyDetailModal";
import { AcknowledgeModal } from "./AcknowledgeModal";
import {
  CATEGORY_OPTIONS,
  STATUS_OPTIONS,
  acknowledgedTone,
  fmtDate,
  fmtDateTime,
  policyCategoryTone,
} from "./labels";

type Tab = "mine" | "catalogue" | "assignments";

export default function PoliciesPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission("policies.manage");
  const canViewAll = canManage || hasPermission("policies.view");

  const visibleTabs: [Tab, string][] = [["mine", "My acknowledgements"]];
  if (canViewAll) visibleTabs.push(["catalogue", "Catalogue"]);
  if (canViewAll) visibleTabs.push(["assignments", "Assignments"]);

  const [tab, setTab] = useState<Tab>(canViewAll ? "catalogue" : "mine");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [detailPolicy, setDetailPolicy] = useState<Policy | null>(null);
  const [ackAssignment, setAckAssignment] = useState<PolicyAssignment | null>(
    null,
  );

  useEffect(() => {
    setPage(1);
    setSearch("");
    setCategory("");
    setStatus("");
  }, [tab]);
  useEffect(() => setPage(1), [search, category, status]);

  const catalogueQuery = useQuery({
    queryKey: ["policies", "catalogue", { search, category, page }],
    queryFn: () =>
      policiesService.list({
        page,
        search: search || undefined,
        category: category || undefined,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === "catalogue",
  });

  const assignmentsQuery = useQuery({
    queryKey: ["policies", "assignments", { status, page }],
    queryFn: () =>
      policiesService.assignments({
        page,
        status: (status || undefined) as "pending" | "acknowledged" | undefined,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === "assignments",
  });

  const mineQuery = useQuery({
    queryKey: ["policies", "mine", { status, page }],
    queryFn: () =>
      policiesService.myAssignments({
        page,
        status: (status || undefined) as "pending" | "acknowledged" | undefined,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === "mine",
  });

  const policyColumns: Column<Policy>[] = [
    { key: "title", header: "Policy", render: (p) => p.title },
    { key: "code", header: "Code", render: (p) => p.code },
    {
      key: "category",
      header: "Category",
      render: (p) => (
        <Badge tone={policyCategoryTone(p.category)}>
          {p.category_display}
        </Badge>
      ),
    },
    {
      key: "version",
      header: "Version",
      render: (p) =>
        p.current_version_detail ? `v${p.current_version_detail.version}` : "—",
    },
    {
      key: "ack",
      header: "Acknowledgement",
      render: (p) => (
        <span className="text-xs">
          {p.assignment_count - p.pending_count}/{p.assignment_count}
          {p.pending_count > 0 ? (
            <Badge tone="warning" className="ml-2">
              {p.pending_count} pending
            </Badge>
          ) : null}
        </span>
      ),
    },
    {
      key: "active",
      header: "Status",
      render: (p) => (
        <Badge tone={p.is_active ? "success" : "neutral"}>
          {p.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "_actions",
      header: "",
      className: "text-right",
      render: (p) =>
        canManage ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setEditingPolicy(p);
            }}
          >
            Edit
          </Button>
        ) : null,
    },
  ];

  const assignmentColumns: Column<PolicyAssignment>[] = [
    {
      key: "employee",
      header: "Employee",
      render: (a) => a.employee_name,
    },
    { key: "policy", header: "Policy", render: (a) => a.policy_title },
    {
      key: "version",
      header: "Version",
      render: (a) => (a.current_version ? `v${a.current_version}` : "—"),
    },
    {
      key: "ack",
      header: "Status",
      render: (a) => (
        <Badge tone={acknowledgedTone(a.is_acknowledged)}>
          {a.is_acknowledged ? "Acknowledged" : "Pending"}
        </Badge>
      ),
    },
    {
      key: "ack_at",
      header: "Acknowledged",
      render: (a) =>
        a.acknowledged_at ? fmtDateTime(a.acknowledged_at) : "—",
    },
    { key: "due", header: "Due", render: (a) => fmtDate(a.due_date) },
  ];

  const myColumns: Column<PolicyAssignment>[] = [
    { key: "policy", header: "Policy", render: (a) => a.policy_title },
    {
      key: "category",
      header: "Category",
      render: (a) => (
        <Badge tone={policyCategoryTone(a.policy_category)}>
          {a.policy_category.replace("_", " ")}
        </Badge>
      ),
    },
    {
      key: "version",
      header: "Current version",
      render: (a) => (a.current_version ? `v${a.current_version}` : "—"),
    },
    {
      key: "status",
      header: "Status",
      render: (a) => (
        <Badge tone={acknowledgedTone(a.is_acknowledged)}>
          {a.is_acknowledged ? "Acknowledged" : "Pending"}
        </Badge>
      ),
    },
    { key: "due", header: "Due", render: (a) => fmtDate(a.due_date) },
  ];

  const pageData =
    tab === "catalogue"
      ? catalogueQuery.data
      : tab === "assignments"
        ? assignmentsQuery.data
        : mineQuery.data;
  const totalPages = pageData?.total_pages ?? 1;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Policies"
        description="Publish HR policies, assign them to employees, and track acknowledgements."
        action={
          canManage && tab === "catalogue" ? (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" />
              New policy
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          <div className="flex gap-1 border-b border-border">
            {visibleTabs.map(([key, label]) => (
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

          {tab === "catalogue" && (
            <div className="flex flex-wrap gap-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search policies…"
                className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <div className="w-56">
                <Select
                  options={CATEGORY_OPTIONS}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
            </div>
          )}
          {(tab === "assignments" || tab === "mine") && (
            <div className="w-44">
              <Select
                options={STATUS_OPTIONS}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
          )}

          {tab === "catalogue" &&
            (catalogueQuery.isError ? (
              <EmptyState
                icon={ShieldCheck}
                title="Could not load policies"
                description={getErrorMessage(catalogueQuery.error)}
              />
            ) : (
              <DataTable
                columns={policyColumns}
                rows={catalogueQuery.data?.results ?? []}
                rowKey={(p) => p.id}
                loading={catalogueQuery.isLoading}
                onRowClick={(p) => setDetailPolicy(p)}
                empty={
                  <EmptyState
                    icon={ShieldCheck}
                    title="No policies yet"
                    description="Create a policy to start tracking acknowledgements."
                  />
                }
              />
            ))}

          {tab === "assignments" &&
            (assignmentsQuery.isError ? (
              <EmptyState
                icon={FileCheck2}
                title="Could not load assignments"
                description={getErrorMessage(assignmentsQuery.error)}
              />
            ) : (
              <DataTable
                columns={assignmentColumns}
                rows={assignmentsQuery.data?.results ?? []}
                rowKey={(a) => a.id}
                loading={assignmentsQuery.isLoading}
                empty={
                  <EmptyState
                    icon={FileCheck2}
                    title="No assignments"
                    description="Assign a policy from the Catalogue tab."
                  />
                }
              />
            ))}

          {tab === "mine" &&
            (mineQuery.isError ? (
              <EmptyState
                icon={FileCheck2}
                title="Could not load your acknowledgements"
                description={getErrorMessage(mineQuery.error)}
              />
            ) : (
              <DataTable
                columns={myColumns}
                rows={mineQuery.data?.results ?? []}
                rowKey={(a) => a.id}
                loading={mineQuery.isLoading}
                onRowClick={(a) => setAckAssignment(a)}
                empty={
                  <EmptyState
                    icon={FileCheck2}
                    title="No policies assigned to you"
                    description="HR will assign policies that need your acknowledgement."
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

      <PolicyFormModal
        open={creating}
        onClose={() => setCreating(false)}
        onSuccess={() => catalogueQuery.refetch()}
      />
      <PolicyFormModal
        open={Boolean(editingPolicy)}
        policy={editingPolicy}
        onClose={() => setEditingPolicy(null)}
        onSuccess={() => catalogueQuery.refetch()}
      />
      <PolicyDetailModal
        open={Boolean(detailPolicy)}
        policy={detailPolicy}
        onClose={() => setDetailPolicy(null)}
        onChanged={() => {
          catalogueQuery.refetch();
          assignmentsQuery.refetch();
        }}
      />
      <AcknowledgeModal
        assignment={ackAssignment}
        onClose={() => setAckAssignment(null)}
        onSuccess={() => mineQuery.refetch()}
      />
    </div>
  );
}
