import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { LifeBuoy, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useDebounced } from "@/hooks/useDebounced";
import { hrCasesService } from "@/services/hrCases";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { CaseCategory, HRCaseListItem } from "@/types";
import { RaiseCaseModal } from "./RaiseCaseModal";
import { CategoryFormModal } from "./CategoryFormModal";
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  caseStatusTone,
  fmtDateTime,
  priorityTone,
} from "./labels";

type Tab = "cases" | "categories";

export default function HRCasesPage() {
  const navigate = useNavigate();
  const canManage = useAuthStore((s) => s.hasPermission)("helpdesk.manage");

  const [tab, setTab] = useState<Tab>("cases");
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);
  const [raising, setRaising] = useState(false);
  const [newCategory, setNewCategory] = useState(false);
  const search = useDebounced(searchInput, 300);

  useEffect(() => {
    setPage(1);
    setSearchInput("");
    setStatus("");
    setPriority("");
  }, [tab]);
  useEffect(() => setPage(1), [search, status, priority]);

  const casesQuery = useQuery({
    queryKey: ["hr-cases", "cases", { search, status, priority, page }],
    queryFn: () =>
      hrCasesService.cases({
        search: search || undefined,
        status: status || undefined,
        priority: priority || undefined,
        page,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === "cases",
  });
  const categoriesQuery = useQuery({
    queryKey: ["hr-cases", "categories", page],
    queryFn: () => hrCasesService.categories({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "categories",
  });

  const caseColumns: Column<HRCaseListItem>[] = [
    {
      key: "subject",
      header: "Case",
      render: (c) => (
        <div>
          <p className="font-medium">{c.subject}</p>
          <p className="text-xs text-muted-foreground">{c.reference}</p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (c) => c.category_name ?? "—",
    },
    { key: "raised_by", header: "Raised by", render: (c) => c.raised_by_name },
    {
      key: "priority",
      header: "Priority",
      render: (c) => (
        <Badge tone={priorityTone(c.priority)}>{c.priority}</Badge>
      ),
    },
    {
      key: "sla",
      header: "SLA due",
      render: (c) => fmtDateTime(c.sla_due_at),
    },
    {
      key: "status",
      header: "Status",
      render: (c) => (
        <Badge tone={caseStatusTone(c.status)}>{c.status_display}</Badge>
      ),
    },
  ];

  const categoryColumns: Column<CaseCategory>[] = [
    { key: "name", header: "Category", render: (c) => c.name },
    { key: "code", header: "Code", render: (c) => c.code },
    {
      key: "sla",
      header: "Default SLA",
      render: (c) => `${c.default_sla_hours}h`,
    },
    { key: "cases", header: "Cases", render: (c) => c.case_count },
    {
      key: "active",
      header: "Status",
      render: (c) => (
        <Badge tone={c.is_active ? "success" : "neutral"}>
          {c.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const pageData = tab === "cases" ? casesQuery.data : categoriesQuery.data;
  const totalPages = pageData?.total_pages ?? 1;

  const headerAction =
    tab === "cases" ? (
      <Button onClick={() => setRaising(true)}>
        <Plus className="h-4 w-4" />
        Raise case
      </Button>
    ) : canManage ? (
      <Button onClick={() => setNewCategory(true)}>
        <Plus className="h-4 w-4" />
        New category
      </Button>
    ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="HR Cases"
        description="Raise and track HR requests and their resolution."
        action={headerAction}
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          <div className="flex gap-1 border-b border-border">
            {(
              [
                ["cases", "Cases"],
                ["categories", "Categories"],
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

          {tab === "cases" && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search cases…"
                  className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <div className="w-40">
                <Select
                  options={STATUS_OPTIONS}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                />
              </div>
              <div className="w-40">
                <Select
                  options={[{ value: "", label: "All priorities" }, ...PRIORITY_OPTIONS]}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                />
              </div>
            </div>
          )}

          {tab === "cases" ? (
            casesQuery.isError ? (
              <EmptyState
                icon={LifeBuoy}
                title="Could not load cases"
                description={getErrorMessage(casesQuery.error)}
              />
            ) : (
              <DataTable
                columns={caseColumns}
                rows={casesQuery.data?.results ?? []}
                rowKey={(c) => c.id}
                loading={casesQuery.isLoading}
                onRowClick={(c) => navigate(`/hr-cases/${c.id}`)}
                empty={
                  <EmptyState
                    icon={LifeBuoy}
                    title="No cases found"
                    description="Raise a case or adjust your filters."
                  />
                }
              />
            )
          ) : categoriesQuery.isError ? (
            <EmptyState
              icon={LifeBuoy}
              title="Could not load categories"
              description={getErrorMessage(categoriesQuery.error)}
            />
          ) : (
            <DataTable
              columns={categoryColumns}
              rows={categoriesQuery.data?.results ?? []}
              rowKey={(c) => c.id}
              loading={categoriesQuery.isLoading}
              empty={
                <EmptyState
                  icon={LifeBuoy}
                  title="No case categories"
                  description="Create a category to organise HR cases."
                />
              }
            />
          )}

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

      <RaiseCaseModal
        open={raising}
        canManage={canManage}
        onClose={() => setRaising(false)}
        onSuccess={() => casesQuery.refetch()}
      />
      <CategoryFormModal
        open={newCategory}
        onClose={() => setNewCategory(false)}
        onSuccess={() => categoriesQuery.refetch()}
      />
    </div>
  );
}
