import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Boxes, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { assetsService } from "@/services/assets";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { Asset, AssetAssignment, AssetCategory } from "@/types";
import { CategoryFormModal } from "./CategoryFormModal";
import { AssetFormModal } from "./AssetFormModal";
import { AssignAssetModal } from "./AssignAssetModal";
import { AssignmentModal } from "./AssignmentModal";
import {
  ASSET_STATUS_OPTIONS,
  ASSIGNMENT_STATUS_OPTIONS,
  assetStatusTone,
  assignmentStatusTone,
  fmtDate,
} from "./labels";

type Tab = "categories" | "assets" | "assignments";

const TABS: [Tab, string][] = [
  ["categories", "Categories"],
  ["assets", "Assets"],
  ["assignments", "Assignments"],
];

export default function AssetsPage() {
  const canManage = useAuthStore((s) => s.hasPermission)("assets.manage");

  const [tab, setTab] = useState<Tab>("assets");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<"category" | "asset" | null>(null);
  const [assignAsset, setAssignAsset] = useState<Asset | null>(null);
  const [assignment, setAssignment] = useState<AssetAssignment | null>(null);

  useEffect(() => {
    setPage(1);
    setStatus("");
  }, [tab]);
  useEffect(() => setPage(1), [status]);

  const categoriesQuery = useQuery({
    queryKey: ["assets", "categories", page],
    queryFn: () => assetsService.categories({ page }),
    placeholderData: keepPreviousData,
    enabled: tab === "categories",
  });
  const assetsQuery = useQuery({
    queryKey: ["assets", "assets", { status, page }],
    queryFn: () => assetsService.assets({ status: status || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "assets",
  });
  const assignmentsQuery = useQuery({
    queryKey: ["assets", "assignments", { status, page }],
    queryFn: () =>
      assetsService.assignments({ status: status || undefined, page }),
    placeholderData: keepPreviousData,
    enabled: tab === "assignments",
  });

  const categoryColumns: Column<AssetCategory>[] = [
    { key: "name", header: "Category", render: (c) => c.name },
    { key: "code", header: "Code", render: (c) => c.code },
    { key: "assets", header: "Assets", render: (c) => c.asset_count },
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

  const assetColumns: Column<Asset>[] = [
    { key: "name", header: "Asset", render: (a) => a.name },
    { key: "tag", header: "Tag", render: (a) => a.asset_tag },
    {
      key: "category",
      header: "Category",
      render: (a) => a.category_name ?? "—",
    },
    {
      key: "condition",
      header: "Condition",
      render: (a) => a.condition_display,
    },
    {
      key: "status",
      header: "Status",
      render: (a) => (
        <Badge tone={assetStatusTone(a.status)}>{a.status_display}</Badge>
      ),
    },
    {
      key: "_actions",
      header: "",
      className: "text-right",
      render: (a) =>
        canManage && a.status === "available" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              setAssignAsset(a);
            }}
          >
            Assign
          </Button>
        ) : null,
    },
  ];

  const assignmentColumns: Column<AssetAssignment>[] = [
    { key: "asset", header: "Asset", render: (a) => a.asset_name },
    { key: "tag", header: "Tag", render: (a) => a.asset_tag },
    { key: "employee", header: "Employee", render: (a) => a.employee_name },
    { key: "issued", header: "Issued", render: (a) => fmtDate(a.issued_date) },
    { key: "due", header: "Due return", render: (a) => fmtDate(a.due_return_date) },
    {
      key: "status",
      header: "Status",
      render: (a) => (
        <Badge tone={assignmentStatusTone(a.status)}>{a.status_display}</Badge>
      ),
    },
  ];

  const pageData =
    tab === "categories"
      ? categoriesQuery.data
      : tab === "assets"
        ? assetsQuery.data
        : assignmentsQuery.data;
  const totalPages = pageData?.total_pages ?? 1;

  const headerAction =
    canManage && tab !== "assignments" ? (
      <Button onClick={() => setModal(tab === "categories" ? "category" : "asset")}>
        <Plus className="h-4 w-4" />
        {tab === "categories" ? "New category" : "New asset"}
      </Button>
    ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assets"
        description="The company asset register and employee assignments."
        action={headerAction}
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

          {(tab === "assets" || tab === "assignments") && (
            <div className="w-44">
              <Select
                options={
                  tab === "assets"
                    ? ASSET_STATUS_OPTIONS
                    : ASSIGNMENT_STATUS_OPTIONS
                }
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
          )}

          {tab === "categories" &&
            (categoriesQuery.isError ? (
              <EmptyState
                icon={Boxes}
                title="Could not load categories"
                description={getErrorMessage(categoriesQuery.error)}
              />
            ) : (
              <DataTable
                columns={categoryColumns}
                rows={categoriesQuery.data?.results ?? []}
                rowKey={(c) => c.id}
                loading={categoriesQuery.isLoading}
                empty={
                  <EmptyState
                    icon={Boxes}
                    title="No asset categories"
                    description="Create a category to organise assets."
                  />
                }
              />
            ))}

          {tab === "assets" &&
            (assetsQuery.isError ? (
              <EmptyState
                icon={Boxes}
                title="Could not load assets"
                description={getErrorMessage(assetsQuery.error)}
              />
            ) : (
              <DataTable
                columns={assetColumns}
                rows={assetsQuery.data?.results ?? []}
                rowKey={(a) => a.id}
                loading={assetsQuery.isLoading}
                empty={
                  <EmptyState
                    icon={Boxes}
                    title="No assets registered"
                    description="Register company assets to track them."
                  />
                }
              />
            ))}

          {tab === "assignments" &&
            (assignmentsQuery.isError ? (
              <EmptyState
                icon={Boxes}
                title="Could not load assignments"
                description={getErrorMessage(assignmentsQuery.error)}
              />
            ) : (
              <DataTable
                columns={assignmentColumns}
                rows={assignmentsQuery.data?.results ?? []}
                rowKey={(a) => a.id}
                loading={assignmentsQuery.isLoading}
                onRowClick={(a) => setAssignment(a)}
                empty={
                  <EmptyState
                    icon={Boxes}
                    title="No asset assignments"
                    description="Assign an asset to an employee to get started."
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

      <CategoryFormModal
        open={modal === "category"}
        onClose={() => setModal(null)}
        onSuccess={() => categoriesQuery.refetch()}
      />
      <AssetFormModal
        open={modal === "asset"}
        onClose={() => setModal(null)}
        onSuccess={() => assetsQuery.refetch()}
      />
      <AssignAssetModal
        asset={assignAsset}
        onClose={() => setAssignAsset(null)}
        onSuccess={() => {
          assetsQuery.refetch();
          assignmentsQuery.refetch();
        }}
      />
      <AssignmentModal
        assignment={assignment}
        canManage={canManage}
        onClose={() => setAssignment(null)}
        onChanged={() => {
          assignmentsQuery.refetch();
          assetsQuery.refetch();
        }}
      />
    </div>
  );
}
