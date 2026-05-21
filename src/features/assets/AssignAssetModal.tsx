import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { assetsService } from "@/services/assets";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import type { Asset } from "@/types";
import { CONDITION_OPTIONS } from "./labels";

interface Props {
  asset: Asset | null;
  onClose: () => void;
  onSuccess: () => void;
}

/** Issue an asset to an employee. */
export function AssignAssetModal({ asset, onClose, onSuccess }: Props) {
  const [employee, setEmployee] = useState("");
  const [issuedDate, setIssuedDate] = useState("");
  const [dueReturnDate, setDueReturnDate] = useState("");
  const [condition, setCondition] = useState("good");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const employeesQuery = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: asset !== null,
  });

  useEffect(() => {
    if (asset) {
      setEmployee("");
      setIssuedDate("");
      setDueReturnDate("");
      setCondition("good");
      setNotes("");
      setError(null);
    }
  }, [asset]);

  async function submit() {
    if (!asset) return;
    setError(null);
    if (!employee) return setError("Select an employee.");

    setSaving(true);
    try {
      await assetsService.assign(asset.id, {
        employee,
        issued_date: issuedDate || undefined,
        due_return_date: dueReturnDate || undefined,
        issue_condition: condition,
        notes: notes || undefined,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to assign the asset."));
    } finally {
      setSaving(false);
    }
  }

  const employeeOptions = (employeesQuery.data?.results ?? []).map((e) => ({
    value: e.id,
    label: `${e.full_name} (${e.employee_number})`,
  }));

  return (
    <Modal
      open={asset !== null}
      onClose={onClose}
      title={asset ? `Assign ${asset.name}` : "Assign asset"}
      description={asset ? `Tag ${asset.asset_tag}` : undefined}
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            Assign
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="Employee"
          placeholder="Select an employee…"
          options={employeeOptions}
          value={employee}
          onChange={(e) => setEmployee(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Issued date"
            type="date"
            value={issuedDate}
            onChange={(e) => setIssuedDate(e.target.value)}
          />
          <Input
            label="Due return date"
            type="date"
            value={dueReturnDate}
            onChange={(e) => setDueReturnDate(e.target.value)}
          />
        </div>
        <Select
          label="Issue condition"
          options={CONDITION_OPTIONS}
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
        />
        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
