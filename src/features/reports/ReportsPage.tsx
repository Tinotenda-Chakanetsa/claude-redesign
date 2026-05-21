import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download, Play, Save } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { reportsService, type ReportFilters } from "@/services/reports";
import { organisationService } from "@/services/organisation";
import { getErrorMessage } from "@/services/apiClient";
import type { SavedReport } from "@/types";
import { SaveReportModal } from "./SaveReportModal";

type RunParams = { report: string; filters: ReportFilters };

/** Humanise a summary key ("total_paid" -> "Total paid"). */
function humanise(key: string): string {
  const text = key.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function ReportsPage() {
  const [reportKey, setReportKey] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [department, setDepartment] = useState("");
  const [runParams, setRunParams] = useState<RunParams | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const catalogueQuery = useQuery({
    queryKey: ["reports", "catalogue"],
    queryFn: () => reportsService.catalogue(),
  });
  const departmentsQuery = useQuery({
    queryKey: ["org", "departments", "options"],
    queryFn: () => organisationService.options("departments"),
  });
  const savedQuery = useQuery({
    queryKey: ["reports", "saved"],
    queryFn: () => reportsService.savedReports(),
  });

  const resultQuery = useQuery({
    queryKey: ["reports", "run", runParams],
    queryFn: () =>
      reportsService.run(runParams!.report, runParams!.filters),
    enabled: runParams !== null,
  });

  function currentFilters(): ReportFilters {
    return {
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      department: department || undefined,
    };
  }

  function run() {
    setPageError(null);
    if (!reportKey) {
      setPageError("Select a report to run.");
      return;
    }
    setRunParams({ report: reportKey, filters: currentFilters() });
  }

  function loadSaved(id: string) {
    const saved = savedQuery.data?.find((s) => s.id === id);
    if (!saved) return;
    const f = saved.filters as ReportFilters;
    setReportKey(saved.report_key);
    setDateFrom((f.date_from as string) ?? "");
    setDateTo((f.date_to as string) ?? "");
    setDepartment((f.department as string) ?? "");
    setRunParams({ report: saved.report_key, filters: f });
  }

  async function exportReport(format: "csv" | "xlsx") {
    if (!reportKey) {
      setPageError("Select a report to export.");
      return;
    }
    setPageError(null);
    setExporting(true);
    try {
      const blob = await reportsService.exportReport(
        reportKey,
        format,
        currentFilters(),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${reportKey}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setPageError(getErrorMessage(err, "Unable to export the report."));
    } finally {
      setExporting(false);
    }
  }

  const reportOptions = [
    { value: "", label: "Select a report…" },
    ...(catalogueQuery.data ?? []).map((r) => ({
      value: r.key,
      label: r.label,
    })),
  ];
  const departmentOptions = [
    { value: "", label: "All departments" },
    ...(departmentsQuery.data ?? []).map((d) => ({
      value: d.id,
      label: String(d.name),
    })),
  ];
  const savedOptions = [
    { value: "", label: "Load a saved report…" },
    ...(savedQuery.data ?? []).map((s: SavedReport) => ({
      value: s.id,
      label: s.is_shared ? `${s.name} (shared)` : s.name,
    })),
  ];

  const result = resultQuery.data;
  const columns: Column<Record<string, unknown>>[] = useMemo(
    () =>
      (result?.columns ?? []).map((c) => ({
        key: c.key,
        header: c.label,
        render: (row: Record<string, unknown>) => {
          const v = row[c.key];
          return v == null || v === "" ? "—" : String(v);
        },
      })),
    [result],
  );
  const summaryEntries = Object.entries(result?.summary ?? {});

  // Report rows have no id — tag each with a stable index key for the table.
  const keyedRows = useMemo(
    () => (result?.rows ?? []).map((row, i) => ({ ...row, __rk: String(i) })),
    [result],
  );

  const description =
    catalogueQuery.data?.find((r) => r.key === reportKey)?.description ?? "";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description="Run, filter and export tenant reports."
      />

      {/* Controls */}
      <Card>
        <CardBody className="space-y-4 pt-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label="Report"
              options={reportOptions}
              value={reportKey}
              onChange={(e) => setReportKey(e.target.value)}
            />
            <Input
              label="Date from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <Input
              label="Date to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            <Select
              label="Department"
              options={departmentOptions}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </div>

          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-60">
              <Select
                label="Saved reports"
                options={savedOptions}
                value=""
                onChange={(e) => e.target.value && loadSaved(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={run} loading={resultQuery.isFetching}>
                <Play className="h-4 w-4" />
                Run
              </Button>
              <Button
                variant="outline"
                disabled={!reportKey}
                onClick={() => setSaveOpen(true)}
              >
                <Save className="h-4 w-4" />
                Save
              </Button>
              <Button
                variant="outline"
                loading={exporting}
                disabled={!reportKey}
                onClick={() => exportReport("csv")}
              >
                <Download className="h-4 w-4" />
                CSV
              </Button>
              <Button
                variant="outline"
                loading={exporting}
                disabled={!reportKey}
                onClick={() => exportReport("xlsx")}
              >
                <Download className="h-4 w-4" />
                XLSX
              </Button>
            </div>
          </div>

          {pageError && (
            <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {pageError}
            </p>
          )}
        </CardBody>
      </Card>

      {/* Summary */}
      {summaryEntries.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {summaryEntries.map(([key, value]) => (
            <div key={key} className="rounded-lg border border-border bg-card p-4">
              <p className="text-2xl font-semibold">{String(value)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {humanise(key)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Results */}
      <Card>
        <CardHeader
          title="Results"
          description={
            result ? `${result.row_count} row(s)` : "Run a report to see results."
          }
        />
        <CardBody>
          {resultQuery.isError ? (
            <EmptyState
              icon={BarChart3}
              title="Could not run the report"
              description={getErrorMessage(resultQuery.error)}
            />
          ) : runParams === null ? (
            <EmptyState
              icon={BarChart3}
              title="No report run yet"
              description="Pick a report, set any filters, and run it."
            />
          ) : (
            <DataTable
              columns={columns}
              rows={keyedRows}
              rowKey={(row) => String(row.__rk)}
              loading={resultQuery.isFetching}
              empty={
                <EmptyState
                  icon={BarChart3}
                  title="No data"
                  description="This report returned no rows for the chosen filters."
                />
              }
            />
          )}
        </CardBody>
      </Card>

      <SaveReportModal
        open={saveOpen}
        reportKey={reportKey}
        filters={currentFilters()}
        onClose={() => setSaveOpen(false)}
        onSuccess={() => savedQuery.refetch()}
      />
    </div>
  );
}
