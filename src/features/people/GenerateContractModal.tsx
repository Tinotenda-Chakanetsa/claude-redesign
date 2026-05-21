import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Badge } from "@/components/ui/Badge";
import { contractsService } from "@/services/contracts";
import { getErrorMessage } from "@/services/apiClient";
import type { EmploymentContract } from "@/types";

interface Props {
  contract: EmploymentContract | null;
  templateId: string;
  /** Display name of the picked template, "" if using built-in layout. */
  templateName: string;
  onClose: () => void;
  onSuccess: () => void;
}

/** Turn ``supervisor_email`` into ``Supervisor email`` for input labels. */
function humanise(token: string): string {
  const cleaned = token.replace(/_/g, " ").trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/** Long-form fields (more than ~60 chars expected) get a textarea. */
const LONG_TOKENS = new Set([
  "special_clause",
  "additional_terms",
  "custom_clause",
  "notes",
]);

/**
 * Generate-contract dialog. Inspects the chosen template's placeholders,
 * splits them into auto vs manual, and asks HR for the manual ones. If
 * the template has no manual tokens (or no template is picked at all)
 * the dialog auto-downloads and dismisses.
 */
export function GenerateContractModal({
  contract,
  templateId,
  templateName,
  onClose,
  onSuccess,
}: Props) {
  const open = Boolean(contract);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoTriggered, setAutoTriggered] = useState(false);

  const tokensQuery = useQuery({
    queryKey: ["contract-template", templateId, "tokens"],
    queryFn: () => contractsService.getTokens(templateId),
    enabled: open && Boolean(templateId),
  });

  const manualTokens = useMemo(
    () => tokensQuery.data?.manual ?? [],
    [tokensQuery.data],
  );
  const autoTokens = useMemo(
    () => tokensQuery.data?.auto ?? [],
    [tokensQuery.data],
  );
  // When there's no template (built-in layout) OR the template has no
  // manual placeholders, skip straight to generating.
  const noManualPrompts =
    !templateId || (tokensQuery.isFetched && manualTokens.length === 0);

  useEffect(() => {
    if (!open) {
      setValues({});
      setError(null);
      setAutoTriggered(false);
    }
  }, [open]);

  useEffect(() => {
    // Pre-seed inputs once the manual list arrives.
    if (manualTokens.length && Object.keys(values).length === 0) {
      const seed: Record<string, string> = {};
      manualTokens.forEach((t) => (seed[t] = ""));
      setValues(seed);
    }
  }, [manualTokens, values]);

  async function generate(extraOverrides: Record<string, string> = {}) {
    if (!contract) return;
    setError(null);
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        ...values,
        ...extraOverrides,
      };
      if (templateId) payload.template_id = templateId;
      await contractsService.generate(contract.id, payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not generate the contract."));
    } finally {
      setBusy(false);
    }
  }

  // Fast path: nothing to ask → generate immediately and close.
  useEffect(() => {
    if (open && noManualPrompts && !autoTriggered && !busy) {
      setAutoTriggered(true);
      generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, noManualPrompts, autoTriggered]);

  if (!contract) return null;

  // Fast path: render a tiny "generating…" modal so the user sees feedback.
  if (noManualPrompts) {
    return (
      <Modal open={open} onClose={onClose} title="Generating contract…">
        <p className="text-sm text-muted-foreground">
          {templateId
            ? "Your template has no template-specific fields to fill — generating the document now."
            : "Using the built-in contract layout — generating the document now."}
        </p>
        {error && (
          <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Fill in template fields${templateName ? ` — ${templateName}` : ""}`}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => generate()} loading={busy}>
            Generate .docx
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Your template needs the following fields that aren't in the
          employee record. Fill them in once and the document downloads
          immediately.
        </p>

        <div className="space-y-3">
          {manualTokens.map((token) => {
            const isLong = LONG_TOKENS.has(token);
            return isLong ? (
              <Textarea
                key={token}
                label={humanise(token)}
                rows={3}
                value={values[token] ?? ""}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [token]: e.target.value }))
                }
              />
            ) : (
              <Input
                key={token}
                label={humanise(token)}
                value={values[token] ?? ""}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [token]: e.target.value }))
                }
              />
            );
          })}
        </div>

        {autoTokens.length > 0 && (
          <details className="rounded-lg border border-border p-3 text-xs">
            <summary className="cursor-pointer text-sm font-medium">
              Auto-filled from system ({autoTokens.length})
            </summary>
            <p className="mt-2 text-muted-foreground">
              These come from the employee, contract and tenant records
              automatically — no input needed.
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {autoTokens.map((t) => (
                <Badge key={t} tone="neutral">
                  {t}
                </Badge>
              ))}
            </div>
          </details>
        )}

        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
