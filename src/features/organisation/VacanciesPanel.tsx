import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { BriefcaseBusiness } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { organisationService, type OrgRecord } from "@/services/organisation";
import { getErrorMessage } from "@/services/apiClient";

const columns: Column<OrgRecord>[] = [
  { key: "name", header: "Position", render: (r) => String(r.name ?? "—") },
  {
    key: "job_title_name",
    header: "Job title",
    render: (r) => String(r.job_title_name ?? "—"),
  },
  {
    key: "department_name",
    header: "Department",
    render: (r) => String(r.department_name ?? "—"),
  },
  {
    key: "grade_name",
    header: "Grade",
    render: (r) => String(r.grade_name ?? "—"),
  },
  {
    key: "headcount",
    header: "Headcount",
    render: (r) => String(r.headcount ?? "—"),
  },
];

/** Vacant positions — supports headcount planning. */
export function VacanciesPanel() {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["org", "vacancies", page],
    queryFn: () => organisationService.vacantPositions(page),
    placeholderData: keepPreviousData,
  });

  const totalPages = data?.total_pages ?? 1;

  return (
    <Card>
      <CardHeader
        title="Vacant positions"
        description="Open positions awaiting a hire."
      />
      <CardBody className="space-y-4">
        {isError ? (
          <EmptyState
            icon={BriefcaseBusiness}
            title="Could not load vacancies"
            description={getErrorMessage(error)}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={data?.results ?? []}
            rowKey={(r) => r.id}
            loading={isLoading}
            empty={
              <EmptyState
                icon={BriefcaseBusiness}
                title="No vacant positions"
                description="Every position is currently filled."
              />
            }
          />
        )}

        {data && data.count > 0 && (
          <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
            <p className="text-muted-foreground">
              {data.count} vacant position{data.count === 1 ? "" : "s"} · page{" "}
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
  );
}
