import { useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { FileSignature, FileText, Plus, Settings2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import { contractsService } from "@/services/contracts";
import { useAuthStore } from "@/store/authStore";
import type { EmploymentContract } from "@/types";
import { NewContractModal } from "./NewContractModal";
import { ContractTemplatesModal } from "./ContractTemplatesModal";
import { GenerateContractModal } from "./GenerateContractModal";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const STATUS_TONES: Record<string, Tone> = {
  draft: "neutral",
  active: "success",
  expired: "warning",
  terminated: "danger",
  renewed: "info",
};

function fmtDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

interface Props {
  employeeId: string;
}

/** Contracts list + new-contract create + Generate .docx per contract. */
export function ContractsPanel({ employeeId }: Props) {
  const canManage = useAuthStore((s) => s.hasPermission)(
    "employees.change_employee",
  );
  const [creating, setCreating] = useState(false);
  const [managingTemplates, setManagingTemplates] = useState(false);
  const [templateId, setTemplateId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [generatingContract, setGeneratingContract] =
    useState<EmploymentContract | null>(null);

  const query = useQuery({
    queryKey: ["contracts", employeeId],
    queryFn: () => contractsService.list(employeeId),
    enabled: Boolean(employeeId),
    placeholderData: keepPreviousData,
  });
  const templatesQuery = useQuery({
    queryKey: ["contracts", "templates"],
    queryFn: () => contractsService.listTemplates(),
    enabled: canManage,
  });
  const templates = templatesQuery.data ?? [];
  // The backend's resolve_template() picks: explicit id, then the tenant
  // default, then the most recent active template, then the built-in
  // layout. Mirror that here so the dropdown's default option label tells
  // the user exactly which template their next "Generate .docx" will use.
  const activeTemplates = useMemo(
    () => templates.filter((t) => t.is_active),
    [templates],
  );
  const resolvedDefault = useMemo(() => {
    const flagged = activeTemplates.find((t) => t.is_default);
    if (flagged) return flagged;
    const byNewest = [...activeTemplates].sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
    return byNewest[0] ?? null;
  }, [activeTemplates]);
  const templateOptions = useMemo(
    () => [
      {
        value: "",
        label: resolvedDefault
          ? `Use ${resolvedDefault.name}${resolvedDefault.is_default ? " (default)" : ""}`
          : "Use built-in layout (no templates uploaded)",
      },
      ...activeTemplates.map((t) => ({ value: t.id, label: t.name })),
    ],
    [activeTemplates, resolvedDefault],
  );

  function downloadDocx(contract: EmploymentContract) {
    // Opens the generate dialog. It inspects the chosen template's
    // placeholders; if everything resolves automatically (or no
    // template is picked) it generates immediately, otherwise it
    // prompts for the template-specific fields first.
    setError(null);
    setGeneratingContract(contract);
  }

  // The template-name picker that drives the modal — empty when using
  // the built-in layout, the chosen template's id+name otherwise.
  const generationTemplateId =
    templateId || (resolvedDefault ? resolvedDefault.id : "");
  const generationTemplateName = templateId
    ? activeTemplates.find((t) => t.id === templateId)?.name ?? ""
    : resolvedDefault?.name ?? "";

  const contracts = query.data ?? [];

  return (
    <>
      <Card>
        <CardHeader
          title="Contracts"
          description="Employment contracts on file. Generate a tenant-branded .docx from any row."
          action={
            canManage ? (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setManagingTemplates(true)}
                >
                  <Settings2 className="h-4 w-4" />
                  Templates
                </Button>
                <Button size="sm" onClick={() => setCreating(true)}>
                  <Plus className="h-4 w-4" />
                  New contract
                </Button>
              </div>
            ) : null
          }
        />
        <CardBody>
          {canManage && templates.length > 0 && (
            <div className="mb-3 max-w-md">
              <Select
                label="Template for next .docx generation"
                options={templateOptions}
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              />
            </div>
          )}
          {error && (
            <p className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          {query.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : contracts.length === 0 ? (
            <EmptyState
              icon={FileSignature}
              title="No contracts on file"
              description={
                canManage
                  ? "Click “New contract” to add one."
                  : "Contact HR to add an employment contract."
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {contracts.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">
                        {c.reference || `Contract ${c.id.slice(0, 8)}`}
                      </p>
                      <Badge tone={STATUS_TONES[c.status] ?? "neutral"}>
                        {c.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {c.contract_type.replace("_", " ")} ·{" "}
                      {fmtDate(c.start_date)}
                      {c.end_date ? ` → ${fmtDate(c.end_date)}` : ""}
                      {c.job_title ? ` · ${c.job_title}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {c.document && (
                      <a
                        href={c.document}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Saved file
                      </a>
                    )}
                    {canManage && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadDocx(c)}
                      >
                        Generate .docx
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <NewContractModal
        open={creating}
        employeeId={employeeId}
        onClose={() => setCreating(false)}
        onSuccess={() => query.refetch()}
      />
      <ContractTemplatesModal
        open={managingTemplates}
        onClose={() => setManagingTemplates(false)}
        onChanged={() => templatesQuery.refetch()}
      />
      <GenerateContractModal
        contract={generatingContract}
        templateId={generationTemplateId}
        templateName={generationTemplateName}
        onClose={() => setGeneratingContract(null)}
        onSuccess={() => query.refetch()}
      />
    </>
  );
}
