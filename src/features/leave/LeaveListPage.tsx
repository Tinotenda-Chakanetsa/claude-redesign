import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { CalendarClock, CalendarPlus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Spinner } from "@/components/ui/Spinner";
import { leaveService } from "@/services/leave";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { LeaveBalance, LeaveRequestListItem } from "@/types";
import { BookLeaveModal } from "./BookLeaveModal";
import { fmtDate, leaveStatusTone } from "./labels";

const columns: Column<LeaveRequestListItem>[] = [
  {
    key: "type",
    header: "Leave type",
    render: (r) => (
      <span className="inline-flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: r.leave_type_colour || "#94a3b8" }}
        />
        <span className="font-medium">{r.leave_type_name}</span>
      </span>
    ),
  },
  {
    key: "employee",
    header: "Employee",
    render: (r) => r.employee_name,
  },
  {
    key: "dates",
    header: "Dates",
    render: (r) => `${fmtDate(r.start_date)} → ${fmtDate(r.end_date)}`,
  },
  {
    key: "days",
    header: "Days",
    render: (r) => r.total_days,
  },
  {
    key: "status",
    header: "Status",
    render: (r) => (
      <Badge tone={leaveStatusTone(r.status)}>{r.status_display}</Badge>
    ),
  },
];

/** A compact card showing one leave-type balance. */
function BalanceCard({ balance }: { balance: LeaveBalance }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <p className="text-xs text-muted-foreground">{balance.leave_type_name}</p>
      <p className="mt-1 text-2xl font-semibold">{balance.available_days}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        days available · {balance.taken_days} taken · {balance.pending_days} pending
      </p>
    </div>
  );
}

type Tab = "mine" | "approvals";

export default function LeaveListPage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canApprove =
    hasPermission("leave.approve") ||
    hasPermission("leave.confirm") ||
    hasPermission("leave.view");

  const [tab, setTab] = useState<Tab>("mine");
  const [page, setPage] = useState(1);
  const [booking, setBooking] = useState(false);

  useEffect(() => setPage(1), [tab]);

  const balancesQuery = useQuery({
    queryKey: ["leave", "my-balances"],
    queryFn: () => leaveService.myBalances(),
  });

  const requestsQuery = useQuery({
    queryKey: ["leave", "requests", tab, page],
    queryFn: () =>
      tab === "mine"
        ? leaveService.mine({ page })
        : leaveService.pendingApprovals({ page }),
    placeholderData: keepPreviousData,
  });

  const data = requestsQuery.data;
  const totalPages = data?.total_pages ?? 1;
  const balances = balancesQuery.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leave"
        description="Book time off, track approvals and view your balances."
        action={
          <Button onClick={() => setBooking(true)}>
            <CalendarPlus className="h-4 w-4" />
            Book leave
          </Button>
        }
      />

      {/* Balances */}
      <Card>
        <CardHeader
          title="My leave balances"
          description="Entitlement remaining for the current year."
        />
        <CardBody>
          {balancesQuery.isLoading ? (
            <div className="flex justify-center py-6">
              <Spinner className="h-6 w-6" />
            </div>
          ) : balances.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No leave balances"
              description="No leave balances have been set up for you yet."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {balances.map((b) => (
                <BalanceCard key={b.id} balance={b} />
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Requests */}
      <Card>
        <CardBody className="space-y-4 pt-5">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-border">
            <TabButton active={tab === "mine"} onClick={() => setTab("mine")}>
              My requests
            </TabButton>
            {canApprove && (
              <TabButton
                active={tab === "approvals"}
                onClick={() => setTab("approvals")}
              >
                Pending approvals
              </TabButton>
            )}
          </div>

          {requestsQuery.isError ? (
            <EmptyState
              icon={CalendarClock}
              title="Could not load leave requests"
              description={getErrorMessage(requestsQuery.error)}
            />
          ) : (
            <DataTable
              columns={columns}
              rows={data?.results ?? []}
              rowKey={(r) => r.id}
              loading={requestsQuery.isLoading}
              onRowClick={(r) => navigate(`/leave/${r.id}`)}
              empty={
                <EmptyState
                  icon={CalendarClock}
                  title={
                    tab === "mine"
                      ? "No leave requests yet"
                      : "Nothing awaiting your approval"
                  }
                  description={
                    tab === "mine"
                      ? "Book leave to create your first request."
                      : "Leave requests needing your decision will appear here."
                  }
                />
              }
            />
          )}

          {data && data.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {data.count} request{data.count === 1 ? "" : "s"} · page {page} of{" "}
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

      <BookLeaveModal
        open={booking}
        onClose={() => setBooking(false)}
        onSuccess={() => {
          requestsQuery.refetch();
          balancesQuery.refetch();
        }}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors " +
        (active
          ? "border-primary text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground")
      }
    >
      {children}
    </button>
  );
}
