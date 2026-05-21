import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Banknote, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { payrollService } from "@/services/payroll";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { PayComponent, PayrollPeriod, Payslip } from "@/types";
import { PeriodFormModal } from "./PeriodFormModal";
import { ComponentFormModal } from "./ComponentFormModal";
import { PayslipModal } from "./PayslipModal";
import { PERIOD_STATUS_OPTIONS, fmtDate, fmtMoney, payrollStatusTone } from "./labels";

type Tab = "periods" | "components" | "payslips";

export default function PayrollPage() {
  const navigate = useNavigate();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission("payroll.manage");
  const canView = canManage || hasPermission("payroll.view");

  const [tab, setTab] = useState<Tab>(canView ? "periods" : "payslips");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [payslip, setPayslip] = useState<Payslip | null>(null);

  useEffect(() => {
    setPage(1);
    setStatus("");
  }, [tab]);
  useEffect(() => setPage(1), [status]);

  const periodsQuery = useQuery({
    queryKey: ["payroll", "periods", { status, page }],
    queryFn: () => payrollService.periods({ status: status || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "periods",
  });
  const componentsQuery = useQuery({
    queryKey: ["payroll", "components"],
    queryFn: () => payrollService.components(),
    enabled: tab === "components",
  });
  const payslipsQuery = useQuery({
    queryKey: ["payroll", "my-payslips", page],
    queryFn: () => payrollService.myPayslips(page),
    placeholderData: keepPreviousData,
    enabled: tab === "payslips",
  });

  const periodColumns: Column<PayrollPeriod>[] = [
    { key: "name", header: "Period", render: (p) => p.name },
    { key: "code", header: "Code", render: (p) => p.code },
    {
      key: "dates",
      header: "Dates",
      render: (p) => `${fmtDate(p.start_date)} → ${fmtDate(p.end_date)}`,
    },
    { key: "records", header: "Records", render: (p) => p.record_count },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <Badge tone={payrollStatusTone(p.status)}>{p.status_display}</Badge>
      ),
    },
  ];

  const componentColumns: Column<PayComponent>[] = [
    { key: "name", header: "Name", render: (c) => c.name },
    { key: "code", header: "Code", render: (c) => c.code },
    {
      key: "type",
      header: "Type",
      render: (c) => (
        <Badge tone={c.component_type === "deduction" ? "danger" : "success"}>
          {c.component_type_display}
        </Badge>
      ),
    },
    {
      key: "amount",
      header: "Default amount",
      render: (c) => fmtMoney(c.default_amount),
    },
    {
      key: "taxable",
      header: "Taxable",
      render: (c) => (c.is_taxable ? "Yes" : "No"),
    },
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

  const payslipColumns: Column<Payslip>[] = [
    { key: "reference", header: "Reference", render: (p) => p.reference },
    { key: "period", header: "Period", render: (p) => p.period_name },
    {
      key: "published",
      header: "Published",
      render: (p) => fmtDate(p.published_at),
    },
  ];

  const tabs: [Tab, string][] = [
    ...(canView
      ? ([
          ["periods", "Periods"],
          ["components", "Pay components"],
        ] as [Tab, string][])
      : []),
    ["payslips", "My payslips"],
  ];

  const periods = periodsQuery.data;
  const payslips = payslipsQuery.data;
  const pageData = tab === "periods" ? periods : tab === "payslips" ? payslips : null;
  const totalPages = pageData?.total_pages ?? 1;

  const headerAction =
    canManage && (tab === "periods" || tab === "components") ? (
      <Button onClick={() => setCreating(true)}>
        <Plus className="h-4 w-4" />
        {tab === "periods" ? "New period" : "New component"}
      </Button>
    ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payroll"
        description="Pay runs, components and payslips."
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

          {tab === "periods" && (
            <div className="w-44">
              <Select
                options={PERIOD_STATUS_OPTIONS}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
          )}

          {tab === "periods" &&
            (periodsQuery.isError ? (
              <EmptyState
                icon={Banknote}
                title="Could not load periods"
                description={getErrorMessage(periodsQuery.error)}
              />
            ) : (
              <DataTable
                columns={periodColumns}
                rows={periods?.results ?? []}
                rowKey={(p) => p.id}
                loading={periodsQuery.isLoading}
                onRowClick={(p) => navigate(`/payroll/periods/${p.id}`)}
                empty={
                  <EmptyState
                    icon={Banknote}
                    title="No payroll periods"
                    description="Create a period to start a pay run."
                  />
                }
              />
            ))}

          {tab === "components" &&
            (componentsQuery.isError ? (
              <EmptyState
                icon={Banknote}
                title="Could not load pay components"
                description={getErrorMessage(componentsQuery.error)}
              />
            ) : (
              <DataTable
                columns={componentColumns}
                rows={componentsQuery.data ?? []}
                rowKey={(c) => c.id}
                loading={componentsQuery.isLoading}
                empty={
                  <EmptyState
                    icon={Banknote}
                    title="No pay components"
                    description="Create allowance and deduction definitions."
                  />
                }
              />
            ))}

          {tab === "payslips" &&
            (payslipsQuery.isError ? (
              <EmptyState
                icon={Banknote}
                title="Could not load payslips"
                description={getErrorMessage(payslipsQuery.error)}
              />
            ) : (
              <DataTable
                columns={payslipColumns}
                rows={payslips?.results ?? []}
                rowKey={(p) => p.id}
                loading={payslipsQuery.isLoading}
                onRowClick={(p) => setPayslip(p)}
                empty={
                  <EmptyState
                    icon={Banknote}
                    title="No payslips yet"
                    description="Published payslips will appear here."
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

      <PeriodFormModal
        open={creating && tab === "periods"}
        onClose={() => setCreating(false)}
        onSuccess={() => periodsQuery.refetch()}
      />
      <ComponentFormModal
        open={creating && tab === "components"}
        onClose={() => setCreating(false)}
        onSuccess={() => componentsQuery.refetch()}
      />
      <PayslipModal payslip={payslip} onClose={() => setPayslip(null)} />
    </div>
  );
}
