import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { ScrollText, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useDebounced } from "@/hooks/useDebounced";
import { auditService } from "@/services/audit";
import { getErrorMessage } from "@/services/apiClient";
import type { AuditLog } from "@/types";
import { AuditLogDetailModal } from "./AuditLogDetailModal";
import { ACTION_OPTIONS, actionTone, fmtDateTime, humanise } from "./labels";

const columns: Column<AuditLog>[] = [
  {
    key: "when",
    header: "When",
    render: (l) => fmtDateTime(l.created_at),
  },
  {
    key: "action",
    header: "Action",
    render: (l) => <Badge tone={actionTone(l.action)}>{humanise(l.action)}</Badge>,
  },
  {
    key: "entity",
    header: "Entity",
    render: (l) => (
      <div>
        <p className="font-medium">{l.entity_type || "—"}</p>
        <p className="text-xs text-muted-foreground">{l.entity_id}</p>
      </div>
    ),
  },
  {
    key: "actor",
    header: "Actor",
    render: (l) => l.actor_email ?? "System",
  },
  {
    key: "description",
    header: "Description",
    render: (l) => l.description || "—",
  },
];

export default function AuditLogsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const search = useDebounced(searchInput, 300);

  useEffect(() => setPage(1), [search, action]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["audit", { search, action, page }],
    queryFn: () =>
      auditService.list({
        search: search || undefined,
        action: action || undefined,
        page,
      }),
    placeholderData: keepPreviousData,
  });

  const totalPages = data?.total_pages ?? 1;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Logs"
        description="An immutable record of every sensitive action in your organisation."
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
                placeholder="Search by entity or description…"
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="w-48">
              <Select
                options={ACTION_OPTIONS}
                value={action}
                onChange={(e) => setAction(e.target.value)}
              />
            </div>
          </div>

          {isError ? (
            <EmptyState
              icon={ScrollText}
              title="Could not load audit logs"
              description={getErrorMessage(error)}
            />
          ) : (
            <DataTable
              columns={columns}
              rows={data?.results ?? []}
              rowKey={(l) => l.id}
              loading={isLoading}
              onRowClick={(l) => setSelected(l)}
              empty={
                <EmptyState
                  icon={ScrollText}
                  title="No audit entries found"
                  description="Try adjusting your search or action filter."
                />
              }
            />
          )}

          {data && data.count > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <p className="text-muted-foreground">
                {data.count} entr{data.count === 1 ? "y" : "ies"} · page {page} of{" "}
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

      <AuditLogDetailModal log={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
