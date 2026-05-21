import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, keepPreviousData, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Banknote, Download } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { PageLoader } from "@/components/ui/Spinner";
import { payrollService } from "@/services/payroll";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { PayrollPeriod, PayrollRecordListItem } from "@/types";
import { RecordModal } from "./RecordModal";
import { fmtDate, fmtMoney, payrollStatusTone } from "./labels";

export default function PeriodDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canManage = useAuthStore((s) => s.hasPermission)("payroll.manage");

  const [page, setPage] = useState(1);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const periodQuery = useQuery({
    queryKey: ["payroll", "period", id],
    queryFn: () => payrollService.period(id),
    enabled: Boolean(id),
  });
  const recordsQuery = useQuery({
    queryKey: ["payroll", "records", id, page],
    queryFn: () => payrollService.records(id, page),
    placeholderData: keepPreviousData,
    enabled: Boolean(id),
  });
  const componentsQuery = useQuery({
    queryKey: ["payroll", "components"],
    queryFn: () => payrollService.components(),
    enabled: canManage,
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["payroll", "period", id] });
    queryClient.invalidateQueries({ queryKey: ["payroll", "records", id] });
    queryClient.invalidateQueries({ queryKey: ["payroll", "periods"] });
  }

  async function runAction(
    action: "generate-records" | "approve" | "mark-paid" | "generate-payslips" | "publish-payslips",
    fail: string,
  ) {
    setActionError(null);
    setBusy(true);
    try {
      await payrollService.periodAction(id, action);
      refresh();
    } catch (err) {
      setActionError(getErrorMessage(err, fail));
    } finally {
      setBusy(false);
    }
  }

  async function exportPeriod(format: "csv" | "xlsx") {
    setActionError(null);
    setBusy(true);
    try {
      const blob = await payrollService.exportPeriod(id, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `payroll_${periodQuery.data?.code ?? id}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(getErrorMessage(err, "Unable to export the period."));
    } finally {
      setBusy(false);
    }
  }

  if (periodQuery.isLoading) return <PageLoader label="Loading period…" />;

  if (periodQuery.isError || !periodQuery.data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/payroll")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Payroll
        </Button>
        <Card>
          <CardBody>
            <EmptyState
              icon={Banknote}
              title="Period not available"
              description={getErrorMessage(
                periodQuery.error,
                "This payroll period could not be loaded.",
              )}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const period: PayrollPeriod = periodQuery.data;
  const records = recordsQuery.data;
  const totalPages = records?.total_pages ?? 1;
  const isOpen = period.status === "draft" || period.status === "processing";

  const columns: Column<PayrollRecordListItem>[] = [
    { key: "employee", header: "Employee", render: (r) => r.employee_name },
    {
      key: "basic",
      header: "Basic salary",
      render: (r) => fmtMoney(r.basic_salary, r.currency),
    },
    {
      key: "gross",
      header: "Gross pay",
      render: (r) => fmtMoney(r.gross_pay, r.currency),
    },
    {
      key: "net",
      header: "Net pay",
      render: (r) => fmtMoney(r.net_pay, r.currency),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={payrollStatusTone(r.status)}>{r.status_display}</Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate("/payroll")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Payroll
      </Button>

      {/* Header */}
      <Card>
        <CardBody className="space-y-3 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold">{period.name}</h1>
            <Badge tone={payrollStatusTone(period.status)}>
              {period.status_display}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {period.code} · {fmtDate(period.start_date)} → {fmtDate(period.end_date)} ·
            pay date {fmtDate(period.pay_date)} · {period.record_count} record
            {period.record_count === 1 ? "" : "s"}
          </p>

          {canManage && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              {isOpen && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={busy}
                    onClick={() =>
                      runAction("generate-records", "Unable to generate records.")
                    }
                  >
                    Generate records
                  </Button>
                  <Button
                    size="sm"
                    loading={busy}
                    onClick={() => runAction("approve", "Unable to approve the period.")}
                  >
                    Approve period
                  </Button>
                </>
              )}
              {period.status === "approved" && (
                <Button
                  size="sm"
                  loading={busy}
                  onClick={() => runAction("mark-paid", "Unable to mark the period paid.")}
                >
                  Mark paid
                </Button>
              )}
              {(period.status === "approved" || period.status === "paid") && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={busy}
                    onClick={() =>
                      runAction("generate-payslips", "Unable to generate payslips.")
                    }
                  >
                    Generate payslips
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={busy}
                    onClick={() =>
                      runAction("publish-payslips", "Unable to publish payslips.")
                    }
                  >
                    Publish payslips
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="outline"
                loading={busy}
                onClick={() => exportPeriod("csv")}
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                loading={busy}
                onClick={() => exportPeriod("xlsx")}
              >
                <Download className="h-4 w-4" />
                Export XLSX
              </Button>
            </div>
          )}
        </CardBody>
      </Card>

      {actionError && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {actionError}
        </p>
      )}

      {/* Records */}
      <Card>
        <CardHeader title="Payroll records" />
        <CardBody className="space-y-4">
          {recordsQuery.isError ? (
            <EmptyState
              icon={Banknote}
              title="Could not load records"
              description={getErrorMessage(recordsQuery.error)}
            />
          ) : (
            <DataTable
              columns={columns}
              rows={records?.results ?? []}
              rowKey={(r) => r.id}
              loading={recordsQuery.isLoading}
              onRowClick={(r) => setRecordId(r.id)}
              empty={
                <EmptyState
                  icon={Banknote}
                  title="No payroll records"
                  description="Generate records to populate this period."
                />
              }
            />
          )}

          {records && records.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {records.count} record{records.count === 1 ? "" : "s"} · page {page}{" "}
                of {totalPages}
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

      <RecordModal
        recordId={recordId}
        canManage={canManage}
        components={componentsQuery.data ?? []}
        onClose={() => setRecordId(null)}
        onChanged={refresh}
      />
    </div>
  );
}
