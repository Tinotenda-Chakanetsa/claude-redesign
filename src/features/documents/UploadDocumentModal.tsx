import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { FileInput } from "@/components/ui/FileInput";
import { documentsService } from "@/services/documents";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";

interface UploadDocumentModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ACCEPT = ".pdf,.doc,.docx,.jpg,.jpeg,.png";

export function UploadDocumentModal({
  open,
  onClose,
  onSuccess,
}: UploadDocumentModalProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage =
    hasPermission("documents.manage") || hasPermission("documents.view");

  const [employee, setEmployee] = useState("");
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [confidential, setConfidential] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const meQuery = useQuery({
    queryKey: ["employee", "me"],
    queryFn: () => employeesService.me(),
    enabled: open,
    retry: false,
  });

  const categoriesQuery = useQuery({
    queryKey: ["document-categories"],
    queryFn: () => documentsService.categories(),
    enabled: open,
  });

  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1 }),
    enabled: open && canManage,
  });

  // Default the employee to the uploader once their profile resolves.
  useEffect(() => {
    if (meQuery.data && !employee) setEmployee(meQuery.data.id);
  }, [meQuery.data, employee]);

  function reset() {
    setEmployee(meQuery.data?.id ?? "");
    setCategory("");
    setTitle("");
    setDescription("");
    setIssueDate("");
    setExpiryDate("");
    setConfidential(false);
    setFile(null);
    setError(null);
  }

  function close() {
    reset();
    onClose();
  }

  async function submit() {
    setError(null);
    if (!employee) return setError("Select the employee this document belongs to.");
    if (!category) return setError("Select a document category.");
    if (!title.trim()) return setError("Enter a document title.");
    if (!file) return setError("Choose a file to upload.");

    setSaving(true);
    try {
      await documentsService.upload({
        employee,
        category,
        title: title.trim(),
        description: description || undefined,
        issue_date: issueDate || undefined,
        expiry_date: expiryDate || undefined,
        is_confidential: confidential,
        file,
      });
      reset();
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to upload the document."));
    } finally {
      setSaving(false);
    }
  }

  const categoryOptions = (categoriesQuery.data ?? []).map((c) => ({
    value: c.id,
    label: c.name,
  }));
  const employeeOptions = (employeesQuery.data?.results ?? []).map((e) => ({
    value: e.id,
    label: `${e.full_name} (${e.employee_number})`,
  }));

  return (
    <Modal
      open={open}
      onClose={close}
      title="Upload document"
      description="Add a document to an employee's records."
      footer={
        <>
          <Button variant="outline" type="button" onClick={close}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Upload
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {canManage && employeeOptions.length > 0 && (
          <Select
            label="Employee"
            placeholder="Select an employee…"
            options={employeeOptions}
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          />
        )}

        <Select
          label="Category"
          placeholder="Select a category…"
          options={categoryOptions}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />

        <Input
          label="Title"
          placeholder="e.g. Employment contract 2026"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <Textarea
          label="Description"
          placeholder="Optional"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Issue date"
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
          />
          <Input
            label="Expiry date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />
        </div>

        <FileInput
          label="File"
          accept={ACCEPT}
          onFileChange={setFile}
        />

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={confidential}
            onChange={(e) => setConfidential(e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          Mark as confidential
        </label>

        {!canManage && meQuery.isError && (
          <p className="rounded-lg bg-warning/15 px-3 py-2 text-sm text-warning">
            You do not have an employee profile in this organisation.
          </p>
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
