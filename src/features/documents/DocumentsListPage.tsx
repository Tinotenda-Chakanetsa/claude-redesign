import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { FileText, Search, Upload } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useDebounced } from "@/hooks/useDebounced";
import { documentsService } from "@/services/documents";
import { getErrorMessage } from "@/services/apiClient";
import type { DocumentListItem } from "@/types";
import { UploadDocumentModal } from "./UploadDocumentModal";
import { STATUS_OPTIONS, documentStatusTone, fmtDate } from "./labels";

const columns: Column<DocumentListItem>[] = [
  {
    key: "title",
    header: "Document",
    render: (d) => (
      <div>
        <p className="font-medium">{d.title}</p>
        <p className="text-xs text-muted-foreground">
          {d.category_name}
          {d.is_confidential ? " · Confidential" : ""}
        </p>
      </div>
    ),
  },
  {
    key: "employee",
    header: "Employee",
    render: (d) => d.employee_name,
  },
  {
    key: "versions",
    header: "Versions",
    render: (d) => d.version_count,
  },
  {
    key: "expiry",
    header: "Expiry",
    render: (d) => fmtDate(d.expiry_date),
  },
  {
    key: "status",
    header: "Status",
    render: (d) => (
      <Badge tone={documentStatusTone(d.status)}>{d.status_display}</Badge>
    ),
  },
];

export default function DocumentsListPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const search = useDebounced(searchInput, 300);

  useEffect(() => setPage(1), [search, status, category]);

  const categoriesQuery = useQuery({
    queryKey: ["document-categories"],
    queryFn: () => documentsService.categories(),
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["documents", { search, status, category, page }],
    queryFn: () =>
      documentsService.list({
        search: search || undefined,
        status: status || undefined,
        category: category || undefined,
        page,
      }),
    placeholderData: keepPreviousData,
  });

  const totalPages = data?.total_pages ?? 1;
  const categoryOptions = [
    { value: "", label: "All categories" },
    ...(categoriesQuery.data ?? []).map((c) => ({
      value: c.id,
      label: c.name,
    })),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Compliance & Documents"
        description="Employee documents, versions and approvals."
        action={
          <Button onClick={() => setUploading(true)}>
            <Upload className="h-4 w-4" />
            Upload document
          </Button>
        }
      />

      <Card>
        <CardBody className="space-y-4 pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by title or employee…"
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="w-44">
              <Select
                options={categoryOptions}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                options={STATUS_OPTIONS}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
          </div>

          {isError ? (
            <EmptyState
              icon={FileText}
              title="Could not load documents"
              description={getErrorMessage(error)}
            />
          ) : (
            <DataTable
              columns={columns}
              rows={data?.results ?? []}
              rowKey={(d) => d.id}
              loading={isLoading}
              onRowClick={(d) => navigate(`/documents/${d.id}`)}
              empty={
                <EmptyState
                  icon={FileText}
                  title="No documents found"
                  description="Upload a document or adjust your filters."
                />
              }
            />
          )}

          {data && data.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {data.count} document{data.count === 1 ? "" : "s"} · page {page} of{" "}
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

      <UploadDocumentModal
        open={uploading}
        onClose={() => setUploading(false)}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
