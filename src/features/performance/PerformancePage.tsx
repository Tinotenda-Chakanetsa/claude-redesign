import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Plus, Target } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { performanceService } from "@/services/performance";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type {
  DevelopmentPlan,
  Goal,
  PerformanceReviewListItem,
  ReviewCycle,
} from "@/types";
import { CycleFormModal } from "./CycleFormModal";
import { GoalFormModal } from "./GoalFormModal";
import { ReviewFormModal } from "./ReviewFormModal";
import { DevPlanFormModal } from "./DevPlanFormModal";
import { GoalModal } from "./GoalModal";
import { fmtDate, statusTone } from "./labels";

type Tab = "cycles" | "goals" | "reviews" | "plans";

const TABS: [Tab, string][] = [
  ["cycles", "Review cycles"],
  ["goals", "Goals"],
  ["reviews", "Reviews"],
  ["plans", "Development plans"],
];

export default function PerformancePage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission("performance.manage");

  const [tab, setTab] = useState<Tab>("cycles");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [goal, setGoal] = useState<Goal | null>(null);

  useEffect(() => setPage(1), [tab]);

  const cyclesQuery = useQuery({
    queryKey: ["performance", "cycles", page],
    queryFn: () => performanceService.cycles({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "cycles",
  });
  const goalsQuery = useQuery({
    queryKey: ["performance", "goals", page],
    queryFn: () => performanceService.goals({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "goals",
  });
  const reviewsQuery = useQuery({
    queryKey: ["performance", "reviews", page],
    queryFn: () => performanceService.reviews({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "reviews",
  });
  const plansQuery = useQuery({
    queryKey: ["performance", "plans", page],
    queryFn: () => performanceService.developmentPlans({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "plans",
  });

  const cycleColumns: Column<ReviewCycle>[] = [
    { key: "name", header: "Cycle", render: (c) => c.name },
    {
      key: "period",
      header: "Period",
      render: (c) => `${fmtDate(c.period_start)} → ${fmtDate(c.period_end)}`,
    },
    { key: "reviews", header: "Reviews", render: (c) => c.review_count },
    {
      key: "status",
      header: "Status",
      render: (c) => <Badge tone={statusTone(c.status)}>{c.status_display}</Badge>,
    },
  ];

  const goalColumns: Column<Goal>[] = [
    { key: "title", header: "Goal", render: (g) => g.title },
    { key: "employee", header: "Employee", render: (g) => g.employee_name },
    { key: "category", header: "Category", render: (g) => g.category_display },
    { key: "progress", header: "Progress", render: (g) => `${g.progress}%` },
    {
      key: "status",
      header: "Status",
      render: (g) => <Badge tone={statusTone(g.status)}>{g.status_display}</Badge>,
    },
  ];

  const reviewColumns: Column<PerformanceReviewListItem>[] = [
    { key: "employee", header: "Employee", render: (r) => r.employee_name },
    { key: "cycle", header: "Cycle", render: (r) => r.cycle_name },
    {
      key: "type",
      header: "Type",
      render: (r) => r.review_type.replace(/_/g, " "),
    },
    {
      key: "rating",
      header: "Rating",
      render: (r) => r.overall_rating ?? "—",
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge tone={statusTone(r.status)}>{r.status_display}</Badge>,
    },
  ];

  const planColumns: Column<DevelopmentPlan>[] = [
    { key: "title", header: "Plan", render: (p) => p.title },
    { key: "employee", header: "Employee", render: (p) => p.employee_name },
    { key: "target", header: "Target date", render: (p) => fmtDate(p.target_date) },
    {
      key: "status",
      header: "Status",
      render: (p) => <Badge tone={statusTone(p.status)}>{p.status_display}</Badge>,
    },
  ];

  const pageData =
    tab === "cycles"
      ? cyclesQuery.data
      : tab === "goals"
        ? goalsQuery.data
        : tab === "reviews"
          ? reviewsQuery.data
          : plansQuery.data;
  const totalPages = pageData?.total_pages ?? 1;

  const newLabel: Record<Tab, string> = {
    cycles: "New cycle",
    goals: "New goal",
    reviews: "New review",
    plans: "New plan",
  };
  const showCreate = tab !== "cycles" || canManage;

  function refetchActive() {
    if (tab === "cycles") cyclesQuery.refetch();
    else if (tab === "goals") goalsQuery.refetch();
    else if (tab === "reviews") reviewsQuery.refetch();
    else plansQuery.refetch();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Performance"
        description="Review cycles, goals, performance reviews and development plans."
        action={
          showCreate ? (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" />
              {newLabel[tab]}
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          <div className="flex gap-1 border-b border-border">
            {TABS.map(([key, label]) => (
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

          {tab === "cycles" &&
            (cyclesQuery.isError ? (
              <EmptyState
                icon={Target}
                title="Could not load cycles"
                description={getErrorMessage(cyclesQuery.error)}
              />
            ) : (
              <DataTable
                columns={cycleColumns}
                rows={cyclesQuery.data?.results ?? []}
                rowKey={(c) => c.id}
                loading={cyclesQuery.isLoading}
                empty={
                  <EmptyState
                    icon={Target}
                    title="No review cycles"
                    description="Create a cycle to schedule reviews."
                  />
                }
              />
            ))}

          {tab === "goals" &&
            (goalsQuery.isError ? (
              <EmptyState
                icon={Target}
                title="Could not load goals"
                description={getErrorMessage(goalsQuery.error)}
              />
            ) : (
              <DataTable
                columns={goalColumns}
                rows={goalsQuery.data?.results ?? []}
                rowKey={(g) => g.id}
                loading={goalsQuery.isLoading}
                onRowClick={(g) => setGoal(g)}
                empty={
                  <EmptyState
                    icon={Target}
                    title="No goals yet"
                    description="Set a goal to start tracking performance."
                  />
                }
              />
            ))}

          {tab === "reviews" &&
            (reviewsQuery.isError ? (
              <EmptyState
                icon={Target}
                title="Could not load reviews"
                description={getErrorMessage(reviewsQuery.error)}
              />
            ) : (
              <DataTable
                columns={reviewColumns}
                rows={reviewsQuery.data?.results ?? []}
                rowKey={(r) => r.id}
                loading={reviewsQuery.isLoading}
                onRowClick={(r) => navigate(`/performance/reviews/${r.id}`)}
                empty={
                  <EmptyState
                    icon={Target}
                    title="No reviews yet"
                    description="Create a performance review to get started."
                  />
                }
              />
            ))}

          {tab === "plans" &&
            (plansQuery.isError ? (
              <EmptyState
                icon={Target}
                title="Could not load development plans"
                description={getErrorMessage(plansQuery.error)}
              />
            ) : (
              <DataTable
                columns={planColumns}
                rows={plansQuery.data?.results ?? []}
                rowKey={(p) => p.id}
                loading={plansQuery.isLoading}
                empty={
                  <EmptyState
                    icon={Target}
                    title="No development plans"
                    description="Create a development plan for an employee."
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

      <CycleFormModal
        open={creating && tab === "cycles"}
        onClose={() => setCreating(false)}
        onSuccess={refetchActive}
      />
      <GoalFormModal
        open={creating && tab === "goals"}
        onClose={() => setCreating(false)}
        onSuccess={refetchActive}
      />
      <ReviewFormModal
        open={creating && tab === "reviews"}
        onClose={() => setCreating(false)}
        onSuccess={refetchActive}
      />
      <DevPlanFormModal
        open={creating && tab === "plans"}
        onClose={() => setCreating(false)}
        onSuccess={refetchActive}
      />
      <GoalModal
        goal={goal}
        onClose={() => setGoal(null)}
        onChanged={() => goalsQuery.refetch()}
      />
    </div>
  );
}
