import { useQuery } from "@tanstack/react-query";
import { Network } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { organisationService } from "@/services/organisation";
import { getErrorMessage } from "@/services/apiClient";
import type { OrgChartNode } from "@/types";

/** One department node and its descendants. */
function Node({ node, depth }: { node: OrgChartNode; depth: number }) {
  return (
    <li>
      <div
        className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
        style={{ marginLeft: depth * 20 }}
      >
        <span className="text-sm font-medium">{node.name}</span>
        <span className="text-xs text-muted-foreground">{node.code}</span>
        {!node.is_active && <Badge tone="neutral">Inactive</Badge>}
      </div>
      {node.children.length > 0 && (
        <ul className="mt-2 space-y-2">
          {node.children.map((child) => (
            <Node key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** The department hierarchy as a nested tree. */
export function OrgChartPanel() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["org", "chart"],
    queryFn: () => organisationService.chart(),
  });

  return (
    <Card>
      <CardHeader
        title="Organisation chart"
        description="The department hierarchy for your organisation."
      />
      <CardBody>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner className="h-6 w-6" />
          </div>
        ) : isError ? (
          <EmptyState
            icon={Network}
            title="Could not load the org chart"
            description={getErrorMessage(error)}
          />
        ) : !data || data.length === 0 ? (
          <EmptyState
            icon={Network}
            title="No departments yet"
            description="Create departments to see the organisation chart."
          />
        ) : (
          <ul className="space-y-2">
            {data.map((node) => (
              <Node key={node.id} node={node} depth={0} />
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
