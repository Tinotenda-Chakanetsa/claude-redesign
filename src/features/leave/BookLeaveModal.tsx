import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { leaveService, type LeaveRequestInput } from "@/services/leave";
import { getErrorMessage } from "@/services/apiClient";
import { PORTION_OPTIONS } from "./labels";

const schema = z
  .object({
    leave_type: z.string().min(1, "Select a leave type."),
    start_date: z.string().min(1, "Start date is required."),
    end_date: z.string().min(1, "End date is required."),
    start_portion: z.string(),
    end_portion: z.string(),
    reason: z.string().optional(),
    contact_during_leave: z.string().optional(),
  })
  .refine((v) => v.end_date >= v.start_date, {
    path: ["end_date"],
    message: "End date cannot be before the start date.",
  });

type FormValues = z.infer<typeof schema>;

interface BookLeaveModalProps {
  open: boolean;
  onClose: () => void;
  /** Called after a request is successfully drafted/submitted. */
  onSuccess: () => void;
}

export function BookLeaveModal({ open, onClose, onSuccess }: BookLeaveModalProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const { data: types } = useQuery({
    queryKey: ["leave-types"],
    queryFn: () => leaveService.types(),
    enabled: open,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { start_portion: "full", end_portion: "full" },
  });

  function close() {
    reset();
    setFormError(null);
    onClose();
  }

  async function persist(values: FormValues, submit: boolean) {
    setFormError(null);
    try {
      const payload: LeaveRequestInput = {
        leave_type: values.leave_type,
        start_date: values.start_date,
        end_date: values.end_date,
        start_portion: values.start_portion,
        end_portion: values.end_portion,
        reason: values.reason || undefined,
        contact_during_leave: values.contact_during_leave || undefined,
      };
      const created = await leaveService.create(payload);
      if (submit) await leaveService.submit(created.id);
      reset();
      onSuccess();
      onClose();
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to save the leave request."));
    }
  }

  const typeOptions = (types ?? []).map((t) => ({
    value: t.id,
    label: t.name,
  }));

  return (
    <Modal
      open={open}
      onClose={close}
      title="Book leave"
      description="Submit a leave request for approval."
      footer={
        <>
          <Button variant="outline" type="button" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="outline"
            type="button"
            loading={isSubmitting}
            onClick={handleSubmit((v) => persist(v, false))}
          >
            Save draft
          </Button>
          <Button
            type="submit"
            form="book-leave-form"
            loading={isSubmitting}
          >
            Submit request
          </Button>
        </>
      }
    >
      <form
        id="book-leave-form"
        onSubmit={handleSubmit((v) => persist(v, true))}
        className="space-y-4"
        noValidate
      >
        <Select
          label="Leave type"
          placeholder="Select a leave type…"
          options={typeOptions}
          error={errors.leave_type?.message}
          {...register("leave_type")}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start date"
            type="date"
            error={errors.start_date?.message}
            {...register("start_date")}
          />
          <Input
            label="End date"
            type="date"
            error={errors.end_date?.message}
            {...register("end_date")}
          />
          <Select
            label="Start day portion"
            options={PORTION_OPTIONS}
            error={errors.start_portion?.message}
            {...register("start_portion")}
          />
          <Select
            label="End day portion"
            options={PORTION_OPTIONS}
            error={errors.end_portion?.message}
            {...register("end_portion")}
          />
        </div>

        <Textarea
          label="Reason"
          placeholder="Optional — give your manager context."
          error={errors.reason?.message}
          {...register("reason")}
        />
        <Input
          label="Contact during leave"
          placeholder="Optional — phone or email"
          error={errors.contact_during_leave?.message}
          {...register("contact_during_leave")}
        />

        {formError && (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  );
}
