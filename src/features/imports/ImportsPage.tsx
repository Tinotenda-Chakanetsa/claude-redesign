import { useEffect, useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Database, Download, FileWarning, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { FileInput } from "@/components/ui/FileInput";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { importsService } from "@/services/imports";
import { getErrorMessage } from "@/services/apiClient";
import type {
  ImportBatch,
  ImportBatchListItem,
  ImportError,
} from "@/types";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STATUS_TONES: Record<string, Tone> = {
  draft: "neutral",
  validated: "info",
  committed: "success",
  failed: "danger",
};

function fmtDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Two-step bulk-import wizard + import history (spec §9.14). */
export default function ImportsPage() {
  const [entityType, setEntityType] = useState("employees");
  const [file, setFile] = useState<File | null>(null);
  const [batch, setBatch] = useState<ImportBatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"validate" | "commit" | "template" | null>(
    null,
  );
  const [page, setPage] = useState(1);

  const entitiesQuery = useQuery({
    queryKey: ["imports", "entity-types"],
    queryFn: () => importsService.entityTypes(),
  });
  const historyQuery = useQuery({
    queryKey: ["imports", "history", page],
    queryFn: () => importsService.list({ page }),
    placeholderData: keepPreviousData,
  });

  const currentEntity = useMemo(
    () => entitiesQuery.data?.find((e) => e.key === entityType) ?? null,
    [entitiesQuery.data, entityType],
  );

  // Reset the wizard when the entity type changes.
  useEffect(() => {
    setBatch(null);
    setFile(null);
    setError(null);
  }, [entityType]);

  async function downloadTemplate() {
    setError(null);
    setBusy("template");
    try {
      const blob = await importsService.downloadTemplate(entityType);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${entityType}_import_template.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to download the template."));
    } finally {
      setBusy(null);
    }
  }

  async function validate() {
    if (!file) return setError("Pick a CSV or XLSX file first.");
    setError(null);
    setBusy("validate");
    try {
      const result = await importsService.validate(entityType, file);
      setBatch(result);
      historyQuery.refetch();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to validate the upload."));
    } finally {
      setBusy(null);
    }
  }

  async function commit() {
    if (!batch || !file) return;
    setError(null);
    setBusy("commit");
    try {
      const result = await importsService.commit(batch.id, file);
      setBatch(result);
      historyQuery.refetch();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to commit the import."));
    } finally {
      setBusy(null);
    }
  }

  async function destroy(b: ImportBatchListItem) {
    if (!window.confirm(`Delete this import history entry?`)) return;
    try {
      await importsService.destroy(b.id);
      historyQuery.refetch();
      if (batch?.id === b.id) {
        setBatch(null);
        setFile(null);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete the batch."));
    }
  }

  const entityOptions = (entitiesQuery.data ?? []).map((e) => ({
    value: e.key,
    label: e.label,
  }));

  const errorColumns: Column<ImportError>[] = [
    { key: "row", header: "Row", render: (e) => e.row_number },
    { key: "field", header: "Field", render: (e) => e.field || "—" },
    { key: "error", header: "Problem", render: (e) => e.error },
  ];

  const historyColumns: Column<ImportBatchListItem>[] = [
    {
      key: "created",
      header: "When",
      render: (b) => fmtDate(b.created_at),
    },
    {
      key: "entity",
      header: "Entity",
      render: (b) => b.entity_type_display,
    },
    {
      key: "file",
      header: "File",
      render: (b) => b.original_filename || "—",
    },
    { key: "total", header: "Rows", render: (b) => b.total_rows },
    {
      key: "valid",
      header: "Valid",
      render: (b) => b.valid_rows,
    },
    {
      key: "errors",
      header: "Errors",
      render: (b) =>
        b.error_rows > 0 ? (
          <Badge tone="danger">{b.error_rows}</Badge>
        ) : (
          0
        ),
    },
    {
      key: "committed",
      header: "Created",
      render: (b) => b.committed_rows,
    },
    {
      key: "status",
      header: "Status",
      render: (b) => (
        <Badge tone={STATUS_TONES[b.status] ?? "neutral"}>
          {b.status_display}
        </Badge>
      ),
    },
    {
      key: "_actions",
      header: "",
      className: "text-right",
      render: (b) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            destroy(b);
          }}
          aria-label="Delete batch"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const canCommit =
    batch !== null &&
    batch.status === "validated" &&
    batch.valid_rows > 0 &&
    file !== null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Import"
        description="Bulk-import organisation data from CSV or XLSX files."
      />

      <Card>
        <CardHeader
          title="New import"
          description="1. Download the template. 2. Fill in your rows. 3. Validate. 4. Commit."
        />
        <CardBody className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Entity"
              options={
                entityOptions.length
                  ? entityOptions
                  : [{ value: "employees", label: "Employees" }]
              }
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
            />
            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={downloadTemplate}
                loading={busy === "template"}
              >
                <Download className="h-4 w-4" />
                Download template
              </Button>
            </div>
          </div>

          {currentEntity && (
            <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <p className="mb-1 font-medium text-foreground">
                Columns ({currentEntity.required.length} required)
              </p>
              <p className="leading-5">
                {currentEntity.columns
                  .map((c) =>
                    currentEntity.required.includes(c) ? `${c}*` : c,
                  )
                  .join(", ")}
              </p>
            </div>
          )}

          <FileInput
            label="Upload"
            accept=".csv,.xlsx"
            onFileChange={(f) => {
              setFile(f);
              setBatch(null);
            }}
          />

          <div className="flex flex-wrap gap-2">
            <Button onClick={validate} loading={busy === "validate"}>
              Validate
            </Button>
            <Button
              variant="outline"
              onClick={commit}
              loading={busy === "commit"}
              disabled={!canCommit}
            >
              Commit ({batch?.valid_rows ?? 0} row
              {batch?.valid_rows === 1 ? "" : "s"})
            </Button>
          </div>

          {error && (
            <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          {batch && (
            <div className="space-y-3 rounded-lg border border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={STATUS_TONES[batch.status] ?? "neutral"}>
                  {batch.status_display}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {batch.total_rows} row{batch.total_rows === 1 ? "" : "s"} ·{" "}
                  {batch.valid_rows} valid · {batch.error_rows} with errors
                  {batch.committed_rows > 0 && (
                    <> · {batch.committed_rows} created</>
                  )}
                </span>
              </div>
              {batch.errors.length > 0 && (
                <DataTable
                  columns={errorColumns}
                  rows={batch.errors}
                  rowKey={(e) => e.id}
                  empty={
                    <EmptyState
                      icon={FileWarning}
                      title="No errors"
                      description="Every row passed validation."
                    />
                  }
                />
              )}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Import history" />
        <CardBody>
          {historyQuery.isError ? (
            <EmptyState
              icon={Database}
              title="Could not load history"
              description={getErrorMessage(historyQuery.error)}
            />
          ) : (
            <DataTable
              columns={historyColumns}
              rows={historyQuery.data?.results ?? []}
              rowKey={(b) => b.id}
              loading={historyQuery.isLoading}
              onRowClick={async (b) => {
                const detail = await importsService.get(b.id);
                setBatch(detail);
                setFile(null);
              }}
              empty={
                <EmptyState
                  icon={Database}
                  title="No imports yet"
                  description="Validated and committed imports appear here."
                />
              }
            />
          )}
          {historyQuery.data && historyQuery.data.count > 0 && (
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {historyQuery.data.count} record
                {historyQuery.data.count === 1 ? "" : "s"} · page {page} of{" "}
                {historyQuery.data.total_pages ?? 1}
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
                  disabled={page >= (historyQuery.data.total_pages ?? 1)}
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
