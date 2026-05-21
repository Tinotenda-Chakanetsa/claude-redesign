import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { FileInput } from "@/components/ui/FileInput";
import { contractsService } from "@/services/contracts";
import { getErrorMessage } from "@/services/apiClient";
import type { ContractTemplate } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

/** HR-only: upload, list, set default and delete tenant contract templates. */
export function ContractTemplatesModal({ open, onClose, onChanged }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  // Default to true — most tenants only need one template; opting out
  // is the unusual case. Without this, first-time uploads silently
  // don't become the tenant default and contract generation falls
  // through to the built-in layout, looking like the feature is broken.
  const [isDefault, setIsDefault] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const templatesQuery = useQuery({
    queryKey: ["contracts", "templates"],
    queryFn: () => contractsService.listTemplates(),
    enabled: open,
  });
  const placeholdersQuery = useQuery({
    queryKey: ["contracts", "placeholders"],
    queryFn: () => contractsService.placeholders(),
    enabled: open,
  });

  function reset() {
    setName("");
    setCode("");
    setDescription("");
    setFile(null);
    setIsDefault(false);
    setError(null);
  }

  async function upload() {
    setError(null);
    if (!name.trim() || !code.trim() || !file) {
      setError("Name, code and template file are required.");
      return;
    }
    setBusy("upload");
    try {
      await contractsService.uploadTemplate({
        name: name.trim(),
        code: code.trim(),
        description,
        file,
        is_default: isDefault,
      });
      reset();
      templatesQuery.refetch();
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not upload the template."));
    } finally {
      setBusy(null);
    }
  }

  async function setAsDefault(template: ContractTemplate) {
    setBusy(template.id);
    try {
      await contractsService.updateTemplate(template.id, { is_default: true });
      templatesQuery.refetch();
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not change default."));
    } finally {
      setBusy(null);
    }
  }

  async function activate(template: ContractTemplate) {
    setBusy(template.id);
    try {
      await contractsService.updateTemplate(template.id, { is_active: true });
      templatesQuery.refetch();
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not activate the template."));
    } finally {
      setBusy(null);
    }
  }

  async function destroy(template: ContractTemplate) {
    if (!window.confirm(`Delete template "${template.name}"?`)) return;
    setBusy(template.id);
    try {
      await contractsService.deleteTemplate(template.id);
      templatesQuery.refetch();
      onChanged?.();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the template."));
    } finally {
      setBusy(null);
    }
  }

  const templates = templatesQuery.data ?? [];
  const placeholders = placeholdersQuery.data ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Contract templates"
      footer={
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground">
          Upload a Word (.docx) document with{" "}
          <code className="rounded bg-muted px-1 text-xs">{`{{ placeholders }}`}</code>{" "}
          where each employee/contract value should appear. The system fills
          them in when generating a contract for an employee.
        </p>

        <div className="rounded-lg border border-border p-3">
          <p className="mb-2 text-sm font-medium">Upload a template</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Standard UK Permanent"
            />
            <Input
              label="Code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. STD-UK-PERM"
            />
          </div>
          <div className="mt-2 space-y-2">
            <Textarea
              label="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
            <FileInput
              label="Word template (.docx)"
              accept=".docx"
              onFileChange={setFile}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
              />
              Set as the default template for this organisation
            </label>
            <Button onClick={upload} loading={busy === "upload"}>
              Upload template
            </Button>
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <div>
          <p className="mb-2 text-sm font-medium">Existing templates</p>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {templates.length === 0 ? (
              <li className="p-3 text-sm text-muted-foreground">
                No templates uploaded yet. Without one, contracts use the
                built-in layout (which is itself configurable via{" "}
                <code className="rounded bg-muted px-1 text-xs">
                  contract.*
                </code>{" "}
                System Settings).
              </li>
            ) : (
              templates.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center gap-2 p-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{t.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.code}
                      {t.description ? ` · ${t.description}` : ""}
                    </p>
                  </div>
                  {t.is_default && <Badge tone="success">Default</Badge>}
                  {!t.is_active && <Badge tone="neutral">Inactive</Badge>}
                  <div className="flex gap-2">
                    <a
                      href={t.template_file}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                    >
                      Download
                    </a>
                    {!t.is_active && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => activate(t)}
                        loading={busy === t.id}
                      >
                        Activate
                      </Button>
                    )}
                    {t.is_active && !t.is_default && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAsDefault(t)}
                        loading={busy === t.id}
                      >
                        Set default
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => destroy(t)}
                      loading={busy === t.id}
                      aria-label="Delete template"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>

        <details className="rounded-lg border border-border p-3 text-xs">
          <summary className="cursor-pointer text-sm font-medium">
            Available placeholders ({placeholders.length})
          </summary>
          <p className="mt-2 text-muted-foreground">
            Use these tokens anywhere in your .docx template — body
            paragraphs, tables, headers/footers all work.
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {placeholders.map((p) => (
              <code
                key={p}
                className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs"
              >{`{{ ${p} }}`}</code>
            ))}
          </div>
        </details>
      </div>
    </Modal>
  );
}
