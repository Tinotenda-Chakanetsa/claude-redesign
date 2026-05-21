import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Search, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useDebounced } from "@/hooks/useDebounced";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import type { EmployeeListItem } from "@/types";
import { humanise, statusTone } from "./labels";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "probation", label: "Probation" },
  { value: "on_leave", label: "On leave" },
  { value: "suspended", label: "Suspended" },
  { value: "notice", label: "Serving notice" },
  { value: "terminated", label: "Terminated" },
  { value: "resigned", label: "Resigned" },
];

const selectClass =
  "h-10 rounded-lg border border-input bg-background px-3 text-sm " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const columns: Column<EmployeeListItem>[] = [
  {
    key: "name",
    header: "Employee",
    render: (e) => (
      <div>
        <p className="font-medium">{e.full_name}</p>
        <p className="text-xs text-muted-foreground">{e.employee_number}</p>
      </div>
    ),
  },
  {
    key: "department",
    header: "Department",
    render: (e) => e.department_name ?? "—",
  },
  {
    key: "job_title",
    header: "Job title",
    render: (e) => e.job_title_name ?? "—",
  },
  {
    key: "manager",
    header: "Line manager",
    render: (e) => e.line_manager_name ?? "—",
  },
  {
    key: "status",
    header: "Status",
    render: (e) => (
      <Badge tone={statusTone(e.employment_status)}>
        {humanise(e.employment_status)}
      </Badge>
    ),
  },
];

export default function PeopleListPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebounced(searchInput, 300);

  // Reset to the first page whenever the filters change.
  useEffect(() => setPage(1), [search, status]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["employees", { search, status, page }],
    queryFn: () =>
      employeesService.list({
        search: search || undefined,
        employment_status: status || undefined,
        page,
      }),
    placeholderData: keepPreviousData,
  });

  const totalPages = data?.total_pages ?? 1;

  return (
    <div className="space-y-5">
      <PageHeader
        title="People"
        description="The employee directory for your organisation."
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, number or email…"
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={selectClass}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {isError ? (
            <EmptyState
              icon={Users}
              title="Could not load employees"
              description={getErrorMessage(error)}
            />
          ) : (
            <DataTable
              columns={columns}
              rows={data?.results ?? []}
              rowKey={(e) => e.id}
              loading={isLoading}
              onRowClick={(e) => navigate(`/people/${e.id}`)}
              empty={
                <EmptyState
                  icon={Users}
                  title="No employees found"
                  description="Try adjusting your search or status filter."
                />
              }
            />
          )}

          {/* Pagination */}
          {data && data.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {data.count} employee{data.count === 1 ? "" : "s"} · page {page} of{" "}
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
    </div>
  );
}
