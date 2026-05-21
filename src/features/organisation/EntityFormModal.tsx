import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select, type SelectOption } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { organisationService, type OrgRecord } from "@/services/organisation";
import { employeesService } from "@/services/employees";
import { getErrorMessage } from "@/services/apiClient";
import type { EntityConfig, FieldDef, RefTarget } from "./config";

type FieldValue = string | number | boolean;

/** Reference-option lists keyed by their target collection. */
function useRefOptions(open: boolean): Record<RefTarget, SelectOption[]> {
  const useOrgOptions = (
    entity: Parameters<typeof organisationService.options>[0],
  ) =>
    useQuery({
      queryKey: ["org", entity, "options"],
      queryFn: () => organisationService.options(entity),
      enabled: open,
    });

  const departments = useOrgOptions("departments");
  const teams = useOrgOptions("teams");
  const positions = useOrgOptions("positions");
  const jobTitles = useOrgOptions("job-titles");
  const grades = useOrgOptions("grades");
  const locations = useOrgOptions("locations");
  const costCentres = useOrgOptions("cost-centres");
  const employees = useQuery({
    queryKey: ["employees", "picker"],
    queryFn: () => employeesService.list({ page: 1, page_size: 200 }),
    enabled: open,
  });

  const orgOpts = (data: OrgRecord[] | undefined): SelectOption[] =>
    (data ?? []).map((r) => ({ value: r.id, label: String(r.name ?? r.id) }));

  return {
    departments: orgOpts(departments.data),
    teams: orgOpts(teams.data),
    positions: orgOpts(positions.data),
    "job-titles": orgOpts(jobTitles.data),
    grades: orgOpts(grades.data),
    locations: orgOpts(locations.data),
    "cost-centres": orgOpts(costCentres.data),
    employees: (employees.data?.results ?? []).map((e) => ({
      value: e.id,
      label: `${e.full_name} (${e.employee_number})`,
    })),
  };
}

function initialValue(field: FieldDef, record: OrgRecord | null): FieldValue {
  if (record) {
    const raw = record[field.name];
    if (field.type === "checkbox") return Boolean(raw);
    if (field.type === "number") return raw == null ? "" : Number(raw);
    return raw == null ? "" : String(raw);
  }
  if (field.type === "checkbox") return field.name === "is_active";
  return "";
}

interface EntityFormModalProps {
  open: boolean;
  config: EntityConfig;
  /** Record being edited, or `null` to create a new one. */
  record: OrgRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function EntityFormModal({
  open,
  config,
  record,
  onClose,
  onSuccess,
}: EntityFormModalProps) {
  const refOptions = useRefOptions(open);
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const initial = useMemo(() => {
    const out: Record<string, FieldValue> = {};
    for (const f of config.fields) out[f.name] = initialValue(f, record);
    return out;
  }, [config, record]);

  useEffect(() => {
    if (open) {
      setValues(initial);
      setError(null);
    }
  }, [open, initial]);

  function setField(name: string, value: FieldValue) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  async function submit() {
    setError(null);
    for (const f of config.fields) {
      if (f.required && !String(values[f.name] ?? "").trim()) {
        setError(`${f.label} is required.`);
        return;
      }
    }

    const payload: Record<string, unknown> = {};
    for (const f of config.fields) {
      const value = values[f.name];
      if (f.type === "checkbox") {
        payload[f.name] = Boolean(value);
      } else if (f.type === "ref") {
        payload[f.name] = value === "" ? null : value;
      } else if (f.type === "number") {
        if (value !== "") payload[f.name] = Number(value);
      } else {
        payload[f.name] = value;
      }
    }

    setSaving(true);
    try {
      if (record) {
        await organisationService.update(config.entity, record.id, payload);
      } else {
        await organisationService.create(config.entity, payload);
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, `Unable to save the ${config.singular.toLowerCase()}.`));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={record ? `Edit ${config.singular.toLowerCase()}` : `New ${config.singular.toLowerCase()}`}
      footer={
        <>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit}>
            {record ? "Save changes" : "Create"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {config.fields.map((f) => {
          const value = values[f.name];
          if (f.type === "checkbox") {
            return (
              <label key={f.name} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={(e) => setField(f.name, e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                />
                {f.label}
              </label>
            );
          }
          if (f.type === "textarea") {
            return (
              <Textarea
                key={f.name}
                label={f.label}
                value={String(value ?? "")}
                onChange={(e) => setField(f.name, e.target.value)}
              />
            );
          }
          if (f.type === "ref") {
            return (
              <Select
                key={f.name}
                label={f.label + (f.required ? "" : " (optional)")}
                placeholder={f.required ? "Select…" : "— None —"}
                options={f.ref ? refOptions[f.ref] : []}
                value={String(value ?? "")}
                onChange={(e) => setField(f.name, e.target.value)}
              />
            );
          }
          return (
            <Input
              key={f.name}
              label={f.label}
              type={f.type === "number" ? "number" : "text"}
              value={String(value ?? "")}
              onChange={(e) => setField(f.name, e.target.value)}
            />
          );
        })}

        {error && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
