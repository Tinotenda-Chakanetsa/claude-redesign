import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { FileInput } from "@/components/ui/FileInput";
import { policiesService } from "@/services/policies";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import type { Policy, PolicyVersion } from "@/types";
import { fmtDate, policyCategoryTone } from "./labels";

interface Props {
  open: boolean;
  policy: Policy | null;
  onClose: () => void;
  onChanged: () => void;
}

/** Versions + assignments + new-version/assign actions for one policy. */
export function PolicyDetailModal({ open, policy, onClose, onChanged }: Props) {
  const [tab, setTab] = useState<"versions" | "assign">("versions");

  useEffect(() => {
    if (open) setTab("versions");
  }, [open, policy?.id]);

  if (!policy) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={policy.title}
      footer={
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge tone={policyCategoryTone(policy.category)}>
            {policy.category_display}
          </Badge>
          <span className="text-muted-foreground">Code: {policy.code}</span>
          {policy.current_version_detail && (
            <span className="text-muted-foreground">
              Current: v{policy.current_version_detail.version}
            </span>
          )}
        </div>
        {policy.description && (
          <p className="text-sm text-muted-foreground">{policy.description}</p>
        )}

        <div className="flex gap-1 border-b border-border">
          {[
            ["versions", "Versions"],
            ["assign", "Assign to employees"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key as "versions" | "assign")}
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

        {tab === "versions" ? (
          <VersionsPanel policy={policy} onChanged={onChanged} />
        ) : (
          <AssignPanel policy={policy} onChanged={onChanged} />
        )}
      </div>
    </Modal>
  );
}

// --------------------------------------------------------------------------
// Versions panel
// --------------------------------------------------------------------------

function VersionsPanel({
  policy,
  onChanged,
}: {
  policy: Policy;
  onChanged: () => void;
}) {
  const [version, setVersion] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [summary, setSummary] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"create" | "publish" | null>(null);

  const versionsQuery = useQuery({
    queryKey: ["policy", policy.id, "versions"],
    queryFn: () => policiesService.listVersions(policy.id),
  });

  async function createVersion() {
    setError(null);
    if (!version.trim()) {
      setError("Version number is required.");
      return;
    }
    setBusy("create");
    try {
      await policiesService.createVersion({
        policy: policy.id,
        version: version.trim(),
        effective_date: effectiveDate || null,
        change_summary: summary,
        document: file,
      });
      setVersion("");
      setEffectiveDate("");
      setSummary("");
      setFile(null);
      versionsQuery.refetch();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create version."));
    } finally {
      setBusy(null);
    }
  }

  async function publishVersion(v: PolicyVersion) {
    if (
      !window.confirm(
        `Publish version ${v.version}? This will reset every employee's ` +
          `acknowledgement so they re-read the new version.`,
      )
    ) {
      return;
    }
    setBusy("publish");
    try {
      await policiesService.publishVersion(v.id);
      versionsQuery.refetch();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Could not publish version."));
    } finally {
      setBusy(null);
    }
  }

  const versions = versionsQuery.data ?? [];

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border p-3">
        <p className="mb-2 text-sm font-medium">Add a new version</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Input
            label="Version"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="e.g. 2.0"
          />
          <Input
            label="Effective date"
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
          />
        </div>
        <div className="mt-2 space-y-2">
          <Textarea
            label="Change summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={2}
          />
          <FileInput
            label="Policy document (PDF/DOCX, optional)"
            accept=".pdf,.docx"
            onFileChange={setFile}
          />
          <Button onClick={createVersion} loading={busy === "create"}>
            Save draft version
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <ul className="divide-y divide-border">
        {versions.length === 0 && (
          <li className="py-2 text-sm text-muted-foreground">
            No versions yet.
          </li>
        )}
        {versions.map((v) => (
          <li
            key={v.id}
            className="flex flex-wrap items-center gap-2 py-2 text-sm"
          >
            <span className="font-medium">v{v.version}</span>
            <Badge tone={v.is_published ? "success" : "neutral"}>
              {v.is_published ? "Published" : "Draft"}
            </Badge>
            <span className="text-muted-foreground">
              {v.effective_date ? `Effective ${fmtDate(v.effective_date)}` : ""}
            </span>
            <span className="ml-auto flex gap-2">
              {v.document && (
                <a
                  href={v.document}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                >
                  Document
                </a>
              )}
              {!v.is_published && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => publishVersion(v)}
                  loading={busy === "publish"}
                >
                  Publish
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// --------------------------------------------------------------------------
// Assignment panel
// --------------------------------------------------------------------------

function AssignPanel({
  policy,
  onChanged,
}: {
  policy: Policy;
  onChanged: () => void;
}) {
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const employeesQuery = useQuery({
    queryKey: ["employees", "list", search],
    queryFn: () =>
      employeesService.list({
        search: search || undefined,
        page_size: 100,
      } as { search?: string; page_size?: number }),
  });

  const employees = useMemo(
    () => employeesQuery.data?.results ?? [],
    [employeesQuery.data],
  );

  function togglePicked(id: string) {
    setPicked((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function assign() {
    setError(null);
    if (picked.size === 0) {
      setError("Pick at least one employee.");
      return;
    }
    setBusy(true);
    try {
      await policiesService.bulkAssign(
        policy.id,
        Array.from(picked),
        dueDate || null,
      );
      setPicked(new Set());
      setDueDate("");
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Could not assign the policy."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Input
        label="Search employees"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Name or employee number…"
      />
      <Input
        label="Due date (optional)"
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
      />
      <div className="max-h-64 overflow-auto rounded-lg border border-border">
        {employeesQuery.isLoading && (
          <p className="p-3 text-sm text-muted-foreground">Loading…</p>
        )}
        {employees.map((e) => (
          <label
            key={e.id}
            className="flex cursor-pointer items-center gap-2 border-b border-border px-3 py-2 text-sm last:border-0 hover:bg-muted"
          >
            <input
              type="checkbox"
              checked={picked.has(e.id)}
              onChange={() => togglePicked(e.id)}
            />
            <span className="flex-1">
              {e.full_name}{" "}
              <span className="text-xs text-muted-foreground">
                · {e.employee_number}
              </span>
            </span>
          </label>
        ))}
        {!employeesQuery.isLoading && employees.length === 0 && (
          <p className="p-3 text-sm text-muted-foreground">No matches.</p>
        )}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end">
        <Button onClick={assign} loading={busy} disabled={picked.size === 0}>
          Assign to {picked.size} employee{picked.size === 1 ? "" : "s"}
        </Button>
      </div>
    </div>
  );
}
