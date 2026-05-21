import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Badge } from "@/components/ui/Badge";
import { onboardingService } from "@/services/onboarding";
import { getErrorMessage } from "@/services/apiClient";
import type { ChecklistTemplate } from "@/types";
import { OWNER_ROLE_OPTIONS } from "./labels";

interface Props {
  template: ChecklistTemplate | null;
  canManage: boolean;
  onClose: () => void;
  /** Called after a task line is added or removed. */
  onChanged: () => void;
}

/** View and edit the task lines of a checklist template. */
export function TemplateTasksModal({
  template,
  canManage,
  onClose,
  onChanged,
}: Props) {
  const [title, setTitle] = useState("");
  const [ownerRole, setOwnerRole] = useState("hr");
  const [sequence, setSequence] = useState("1");
  const [dueOffset, setDueOffset] = useState("0");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function addTask() {
    if (!template) return;
    setError(null);
    if (!title.trim()) return setError("A task title is required.");

    setBusy(true);
    try {
      await onboardingService.createTaskTemplate({
        template: template.id,
        title: title.trim(),
        description,
        owner_role: ownerRole,
        sequence: Number(sequence) || 0,
        due_offset_days: Number(dueOffset) || 0,
      });
      setTitle("");
      setDescription("");
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to add the task."));
    } finally {
      setBusy(false);
    }
  }

  async function removeTask(id: string) {
    setError(null);
    setBusy(true);
    try {
      await onboardingService.removeTaskTemplate(id);
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to remove the task."));
    } finally {
      setBusy(false);
    }
  }

  const tasks = [...(template?.task_templates ?? [])].sort(
    (a, b) => a.sequence - b.sequence,
  );

  return (
    <Modal
      open={template !== null}
      onClose={onClose}
      title={template ? `${template.name} — tasks` : "Template tasks"}
      description="Task lines instantiated when a programme starts from this template."
      footer={
        <Button variant="outline" type="button" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No task lines yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li
                key={t.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {t.sequence}. {t.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <Badge tone="info">{t.owner_role_display}</Badge>
                    <span className="ml-2">
                      due +{t.due_offset_days} day
                      {t.due_offset_days === 1 ? "" : "s"}
                    </span>
                  </p>
                </div>
                {canManage && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => removeTask(t.id)}
                    aria-label="Remove task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}

        {canManage && (
          <div className="space-y-3 border-t border-border pt-4">
            <p className="text-sm font-medium">Add a task line</p>
            <Input
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label="Owner"
                options={OWNER_ROLE_OPTIONS}
                value={ownerRole}
                onChange={(e) => setOwnerRole(e.target.value)}
              />
              <Input
                label="Sequence"
                type="number"
                value={sequence}
                onChange={(e) => setSequence(e.target.value)}
              />
              <Input
                label="Due offset (days)"
                type="number"
                value={dueOffset}
                onChange={(e) => setDueOffset(e.target.value)}
              />
            </div>
            <Textarea
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button loading={busy} onClick={addTask}>
              Add task
            </Button>
          </div>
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
