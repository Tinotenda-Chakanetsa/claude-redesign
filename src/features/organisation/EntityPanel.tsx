import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Building2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useDebounced } from "@/hooks/useDebounced";
import { organisationService, type OrgRecord } from "@/services/organisation";
import { getErrorMessage } from "@/services/apiClient";
import type { EntityConfig } from "./config";
import { EntityFormModal } from "./EntityFormModal";

/** Render one cell value — booleans become status badges. */
function renderCell(key: string, value: unknown) {
  if (typeof value === "boolean") {
    if (key === "is_active") {
      return (
        <Badge tone={value ? "success" : "neutral"}>
          {value ? "Active" : "Inactive"}
        </Badge>
      );
    }
    return value ? <Badge tone="warning">Yes</Badge> : "—";
  }
  if (value == null || value === "") return "—";
  return String(value);
}

interface EntityPanelProps {
  config: EntityConfig;
  canManage: boolean;
}

/** Generic list panel for one structural entity. */
export function EntityPanel({ config, canManage }: EntityPanelProps) {
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<OrgRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const search = useDebounced(searchInput, 300);

  useEffect(() => setPage(1), [search]);
  // Reset transient UI when switching entity tabs.
  useEffect(() => {
    setSearchInput("");
    setPage(1);
  }, [config.entity]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["org", config.entity, { search, page }],
    queryFn: () =>
      organisationService.list(config.entity, {
        search: search || undefined,
        page,
      }),
    placeholderData: keepPreviousData,
  });

  const totalPages = data?.total_pages ?? 1;

  const columns: Column<OrgRecord>[] = [
    ...config.columns.map((c) => ({
      key: c.key,
      header: c.header,
      render: (row: OrgRecord) => renderCell(c.key, row[c.key]),
    })),
    ...(canManage
      ? [
          {
            key: "_actions",
            header: "",
            className: "w-px whitespace-nowrap text-right",
            render: (row: OrgRecord) => (
              <div className="flex justify-end gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditing(row)}
                  aria-label="Edit"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  loading={deleting === row.id}
                  onClick={() => remove(row)}
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  async function remove(row: OrgRecord) {
    const label = String(row.name ?? "this record");
    if (!window.confirm(`Delete ${config.singular.toLowerCase()} "${label}"?`)) {
      return;
    }
    setDeleting(row.id);
    try {
      await organisationService.remove(config.entity, row.id);
      refetch();
    } catch (err) {
      window.alert(getErrorMessage(err, "Unable to delete this record."));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-4 pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={`Search ${config.label.toLowerCase()}…`}
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          {canManage && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" />
              New {config.singular.toLowerCase()}
            </Button>
          )}
        </div>

        {isError ? (
          <EmptyState
            icon={Building2}
            title={`Could not load ${config.label.toLowerCase()}`}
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
                icon={Building2}
                title={`No ${config.label.toLowerCase()} yet`}
                description={
                  canManage
                    ? `Create your first ${config.singular.toLowerCase()}.`
                    : "Nothing has been set up here yet."
                }
              />
            }
          />
        )}

        {data && data.count > 0 && (
          <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
            <p className="text-muted-foreground">
              {data.count} record{data.count === 1 ? "" : "s"} · page {page} of{" "}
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

      <EntityFormModal
        open={creating || editing !== null}
        config={config}
        record={editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSuccess={() => refetch()}
      />
    </Card>
  );
}
