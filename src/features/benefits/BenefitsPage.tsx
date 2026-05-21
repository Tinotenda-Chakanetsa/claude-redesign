import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Plus, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { benefitsService } from "@/services/benefits";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { BenefitType, EmployeeBenefitListItem } from "@/types";
import { BenefitTypeFormModal } from "./BenefitTypeFormModal";
import { EnrolModal } from "./EnrolModal";
import { EnrolmentModal } from "./EnrolmentModal";
import { CATEGORY_OPTIONS, STATUS_OPTIONS, enrolmentStatusTone } from "./labels";

type Tab = "types" | "enrolments" | "mine";

export default function BenefitsPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission("benefits.manage");
  const canView = canManage || hasPermission("benefits.view");

  const [tab, setTab] = useState<Tab>(canView ? "types" : "mine");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [creatingType, setCreatingType] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrolmentId, setEnrolmentId] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
    setFilter("");
  }, [tab]);
  useEffect(() => setPage(1), [filter]);

  const typesQuery = useQuery({
    queryKey: ["benefits", "types", { filter, page }],
    queryFn: () =>
      benefitsService.types({ category: filter || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "types",
  });
  const enrolmentsQuery = useQuery({
    queryKey: ["benefits", "enrolments", { filter, page }],
    queryFn: () =>
      benefitsService.enrolments({ status: filter || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "enrolments",
  });
  const mineQuery = useQuery({
    queryKey: ["benefits", "my-benefits", page],
    queryFn: () => benefitsService.myBenefits(page),
    placeholderData: keepPreviousData,
    enabled: tab === "mine",
  });

  const typeColumns: Column<BenefitType>[] = [
    { key: "name", header: "Benefit", render: (t) => t.name },
    { key: "category", header: "Category", render: (t) => t.category_display },
    { key: "provider", header: "Provider", render: (t) => t.provider || "—" },
    {
      key: "enrolments",
      header: "Enrolments",
      render: (t) => t.enrolment_count,
    },
    {
      key: "active",
      header: "Status",
      render: (t) => (
        <Badge tone={t.is_active ? "success" : "neutral"}>
          {t.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  const enrolmentColumns: Column<EmployeeBenefitListItem>[] = [
    { key: "employee", header: "Employee", render: (e) => e.employee_name },
    { key: "benefit", header: "Benefit", render: (e) => e.benefit_type_name },
    {
      key: "ee",
      header: "Employee contrib.",
      render: (e) => e.employee_contribution,
    },
    {
      key: "er",
      header: "Employer contrib.",
      render: (e) => e.employer_contribution,
    },
    {
      key: "status",
      header: "Status",
      render: (e) => (
        <Badge tone={enrolmentStatusTone(e.status)}>{e.status_display}</Badge>
      ),
    },
  ];

  const tabs: [Tab, string][] = [
    ...(canView ? ([["types", "Benefit types"]] as [Tab, string][]) : []),
    ...(canManage ? ([["enrolments", "Enrolments"]] as [Tab, string][]) : []),
    ["mine", "My benefits"],
  ];

  const pageData =
    tab === "types"
      ? typesQuery.data
      : tab === "enrolments"
        ? enrolmentsQuery.data
        : mineQuery.data;
  const totalPages = pageData?.total_pages ?? 1;

  const headerAction =
    tab === "types" && canManage ? (
      <Button onClick={() => setCreatingType(true)}>
        <Plus className="h-4 w-4" />
        New benefit type
      </Button>
    ) : (
      <Button onClick={() => setEnrolling(true)}>
        <Plus className="h-4 w-4" />
        Enrol
      </Button>
    );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Benefits"
        description="The benefit catalogue and employee enrolments."
        action={headerAction}
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-border">
            {tabs.map(([key, label]) => (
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

          {(tab === "types" || tab === "enrolments") && (
            <div className="w-48">
              <Select
                options={
                  tab === "types"
                    ? [{ value: "", label: "All categories" }, ...CATEGORY_OPTIONS]
                    : STATUS_OPTIONS
                }
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
          )}

          {tab === "types" &&
            (typesQuery.isError ? (
              <EmptyState
                icon={ShieldCheck}
                title="Could not load benefit types"
                description={getErrorMessage(typesQuery.error)}
              />
            ) : (
              <DataTable
                columns={typeColumns}
                rows={typesQuery.data?.results ?? []}
                rowKey={(t) => t.id}
                loading={typesQuery.isLoading}
                empty={
                  <EmptyState
                    icon={ShieldCheck}
                    title="No benefit types"
                    description="Create a benefit to build the catalogue."
                  />
                }
              />
            ))}

          {(tab === "enrolments" || tab === "mine") &&
            (() => {
              const query = tab === "enrolments" ? enrolmentsQuery : mineQuery;
              return query.isError ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="Could not load enrolments"
                  description={getErrorMessage(query.error)}
                />
              ) : (
                <DataTable
                  columns={enrolmentColumns}
                  rows={query.data?.results ?? []}
                  rowKey={(e) => e.id}
                  loading={query.isLoading}
                  onRowClick={(e) => setEnrolmentId(e.id)}
                  empty={
                    <EmptyState
                      icon={ShieldCheck}
                      title="No enrolments"
                      description={
                        tab === "mine"
                          ? "Enrol in a benefit to get started."
                          : "No employee benefit enrolments yet."
                      }
                    />
                  }
                />
              );
            })()}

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

      <BenefitTypeFormModal
        open={creatingType}
        onClose={() => setCreatingType(false)}
        onSuccess={() => typesQuery.refetch()}
      />
      <EnrolModal
        open={enrolling}
        canManage={canManage}
        onClose={() => setEnrolling(false)}
        onSuccess={() => {
          enrolmentsQuery.refetch();
          mineQuery.refetch();
        }}
      />
      <EnrolmentModal
        enrolmentId={enrolmentId}
        canManage={canManage}
        onClose={() => setEnrolmentId(null)}
        onChanged={() => {
          enrolmentsQuery.refetch();
          mineQuery.refetch();
        }}
      />
    </div>
  );
}
