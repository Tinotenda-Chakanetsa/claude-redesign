import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Settings as SettingsIcon } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { settingsService } from "@/services/settings";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import type { SystemSetting } from "@/types";

const BOOLEAN_OPTIONS = [
  { value: "true", label: "Enabled" },
  { value: "false", label: "Disabled" },
];

/** Turn a group key into a heading ("self_service" -> "Self service"). */
function humanise(value: string): string {
  if (!value) return "General";
  const text = value.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A single editable setting row. */
function SettingRow({
  setting,
  canEdit,
}: {
  setting: SystemSetting;
  canEdit: boolean;
}) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(setting.value);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(setting.value);
  }, [setting.value]);

  const mutation = useMutation({
    mutationFn: () => settingsService.update(setting.id, value),
    onSuccess: () => {
      setError(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const editable = canEdit && setting.is_editable;
  const dirty = value !== setting.value;

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium">{setting.label}</p>
          {setting.is_public && <Badge tone="info">Public</Badge>}
          {!setting.is_editable && <Badge tone="neutral">Locked</Badge>}
        </div>
        {setting.description && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            {setting.description}
          </p>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">
          {setting.key} · {setting.value_type_display}
        </p>
        {error && <p className="mt-1 text-xs text-danger">{error}</p>}
      </div>

      <div className="flex w-full items-start gap-2 sm:w-80">
        <div className="min-w-0 flex-1">
          {setting.value_type === "boolean" ? (
            <Select
              options={BOOLEAN_OPTIONS}
              value={value === "true" ? "true" : "false"}
              disabled={!editable}
              onChange={(e) => setValue(e.target.value)}
            />
          ) : setting.value_type === "json" ? (
            <Textarea
              rows={2}
              value={value}
              disabled={!editable}
              onChange={(e) => setValue(e.target.value)}
            />
          ) : (
            <Input
              type={
                setting.value_type === "integer" ||
                setting.value_type === "decimal"
                  ? "number"
                  : "text"
              }
              value={value}
              disabled={!editable}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
        </div>
        {editable && (
          <Button
            size="sm"
            variant={dirty ? "primary" : "outline"}
            disabled={!dirty}
            loading={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {saved ? <Check className="h-4 w-4" /> : "Save"}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canManage = hasPermission("tenant.manage_settings");
  const [seedError, setSeedError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["settings"],
    queryFn: () => settingsService.list(),
  });

  const seedMutation = useMutation({
    mutationFn: () => settingsService.seedDefaults(),
    onSuccess: () => {
      setSeedError(null);
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (err) => setSeedError(getErrorMessage(err)),
  });

  if (isLoading) return <PageLoader label="Loading settings…" />;

  // Group the settings by their `group` key.
  const groups = new Map<string, SystemSetting[]>();
  for (const s of data ?? []) {
    const list = groups.get(s.group) ?? [];
    list.push(s);
    groups.set(s.group, list);
  }
  const groupEntries = [...groups.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organisation Settings"
        description="Operational configuration for your organisation."
        action={
          canManage ? (
            <Button
              variant="outline"
              loading={seedMutation.isPending}
              onClick={() => seedMutation.mutate()}
            >
              Seed defaults
            </Button>
          ) : undefined
        }
      />

      {seedError && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {seedError}
        </p>
      )}

      {isError ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={SettingsIcon}
              title="Could not load settings"
              description={getErrorMessage(error)}
            />
          </CardBody>
        </Card>
      ) : groupEntries.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={SettingsIcon}
              title="No settings configured"
              description={
                canManage
                  ? "Use “Seed defaults” to create the standard settings."
                  : "No settings are available to you."
              }
            />
          </CardBody>
        </Card>
      ) : (
        groupEntries.map(([group, settings]) => (
          <Card key={group}>
            <CardHeader title={humanise(group)} />
            <CardBody className="pt-0">
              {settings.map((s) => (
                <SettingRow key={s.id} setting={s} canEdit={canManage} />
              ))}
            </CardBody>
          </Card>
        ))
      )}
    </div>
  );
}
